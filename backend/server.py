import asyncio
import json
import logging
import os
import re
import uuid
from contextlib import suppress
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated, Any, Literal, Optional

from bson import ObjectId
from bson.errors import InvalidId
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, FastAPI, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator, model_validator
from pymongo import ASCENDING, DESCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

try:
    from backend.clerk_auth import clerk_router, require_user
    from backend import nrr_engine as engine
    from backend.seed import SAMPLE_SCENARIOS, sample_tournament
except ModuleNotFoundError:
    from clerk_auth import clerk_router, require_user
    import nrr_engine as engine
    from seed import SAMPLE_SCENARIOS, sample_tournament

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]

INDEXES: dict[str, list[IndexModel]] = {
    "tournaments": [IndexModel([("user_id", ASCENDING), ("created_at", ASCENDING)], name="user_created")],
    "scenarios": [IndexModel([("user_id", ASCENDING), ("tournament_id", ASCENDING), ("created_at", DESCENDING)], name="user_tour")],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logging.getLogger(__name__).error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


app = FastAPI(title="NRR Lab")
api = APIRouter(prefix="/api")

# ---------- models ----------
PyObjectId = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, ObjectId) else v)]
OVERS_RE = re.compile(r"^\d{1,3}(\.[0-5])?$")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="ignore")
    id: Optional[PyObjectId] = Field(default=None, alias="_id")

    @classmethod
    def from_mongo(cls, doc: dict):
        return cls.model_validate(doc)

    def to_mongo(self) -> dict:
        d = self.model_dump(by_alias=True, exclude={"id"})
        if self.id:
            d["_id"] = ObjectId(self.id)
        return d


class Innings(BaseModel):
    runs: int = Field(ge=0, le=1000)
    overs: str
    all_out: bool = False

    @field_validator("overs")
    @classmethod
    def check_overs(cls, v):
        v = str(v).strip()
        if not OVERS_RE.match(v):
            raise ValueError("Overs must look like 46.2 (balls 0-5)")
        return v if "." in v else f"{v}.0"


class MatchResult(BaseModel):
    batting_first: str
    inn1: Innings
    inn2: Innings


class Team(BaseModel):
    id: str = Field(min_length=1, max_length=40)
    name: str = Field(min_length=1, max_length=60)
    code: str = Field(min_length=1, max_length=6)
    color: str = "#64748B"


class Fixture(BaseModel):
    id: str = Field(default_factory=lambda: uuid.uuid4().hex[:8])
    team_a: str
    team_b: str
    status: Literal["upcoming", "completed", "no_result"] = "upcoming"
    venue: str = ""
    result: Optional[MatchResult] = None


class TournamentIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    format: str = "ODI"
    overs_per_innings: int = Field(50, ge=1, le=50)
    qualify_count: int = Field(2, ge=1)
    points_win: int = Field(2, ge=1, le=10)
    points_nr: int = Field(1, ge=0, le=10)
    use_h2h: bool = True
    teams: list[Team] = Field(min_length=2, max_length=16)
    fixtures: list[Fixture] = []
    auto_round_robin: bool = False

    @model_validator(mode="after")
    def validate_all(self):
        ids = [t.id for t in self.teams]
        if len(set(ids)) != len(ids):
            raise ValueError("Team ids must be unique")
        if self.qualify_count >= len(self.teams):
            raise ValueError("Qualify count must be less than number of teams")
        if self.auto_round_robin and not self.fixtures:
            self.fixtures = [Fixture(team_a=a, team_b=b) for i, a in enumerate(ids) for b in ids[i + 1:]]
        quota_balls = self.overs_per_innings * 6
        for f in self.fixtures:
            if f.team_a not in ids or f.team_b not in ids or f.team_a == f.team_b:
                raise ValueError(f"Fixture {f.id}: invalid teams")
            if f.status == "completed":
                r = f.result
                if not r or r.batting_first not in (f.team_a, f.team_b):
                    raise ValueError(f"Fixture {f.id}: completed match needs a scorecard")
                for inn in (r.inn1, r.inn2):
                    if engine.to_balls(inn.overs) > quota_balls:
                        raise ValueError(f"Fixture {f.id}: overs exceed {self.overs_per_innings}-over quota")
            else:
                f.result = None
        return self


class Tournament(BaseDocument, TournamentIn):
    user_id: str
    is_sample: bool = False
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)


class Outcome(BaseModel):
    result: Literal["win", "nr"]
    winner: Optional[str] = None
    mode: Literal["defend", "chase"] = "defend"
    par: int = Field(280, ge=1, le=600)
    margin: int = Field(20, ge=1, le=600)
    chase_overs: str = "45.0"

    @field_validator("chase_overs")
    @classmethod
    def check_overs(cls, v):
        if not OVERS_RE.match(str(v).strip()):
            raise ValueError("Overs must look like 45.3")
        return str(v).strip()


class SimRequest(BaseModel):
    outcomes: dict[str, Outcome] = {}


class ThresholdRequest(SimRequest):
    team_id: str
    rival_id: str
    par: int = Field(280, ge=1, le=600)
    fixture_id: Optional[str] = None


class ExportRequest(SimRequest):
    scenario_name: str = "Current sandbox"
    format: Literal["json", "text"] = "json"


class ScenarioIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    notes: str = Field("", max_length=300)
    outcomes: dict[str, Outcome] = {}


class Scenario(BaseDocument, ScenarioIn):
    user_id: str
    tournament_id: str
    created_at: str = Field(default_factory=now_iso)


# ---------- helpers ----------
def oid(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise HTTPException(404, "Not found")


async def get_tournament(tid: str, user: dict) -> Tournament:
    doc = await db.tournaments.find_one({"_id": oid(tid), "user_id": user["user_id"]})
    if not doc:
        raise HTTPException(404, "Tournament not found")
    return Tournament.from_mongo(doc)


def engine_dict(t: Tournament) -> dict:
    return t.model_dump(exclude={"id"})


def outcomes_dict(outcomes: dict[str, Outcome]) -> dict[str, dict]:
    return {k: v.model_dump() for k, v in outcomes.items()}


async def seed_for(user_id: str) -> None:
    t = Tournament(user_id=user_id, **sample_tournament())
    res = await db.tournaments.insert_one(t.to_mongo())
    for s in SAMPLE_SCENARIOS:
        sc = Scenario(user_id=user_id, tournament_id=str(res.inserted_id), name=s["name"], outcomes=s["outcomes"])
        await db.scenarios.insert_one(sc.to_mongo())


# ---------- routes ----------
@api.get("/")
async def root():
    return {"app": "NRR Lab", "ok": True}


@api.get("/tournaments")
async def list_tournaments(user: dict = Depends(require_user)):
    if await db.tournaments.count_documents({"user_id": user["user_id"]}) == 0:
        await seed_for(user["user_id"])
    docs = await db.tournaments.find({"user_id": user["user_id"]}).sort("created_at", 1).to_list(200)
    return [{"id": str(d["_id"]), "name": d["name"], "is_sample": d.get("is_sample", False),
             "teams": len(d["teams"]), "fixtures": len(d["fixtures"])} for d in docs]


@api.post("/tournaments/sample")
async def create_sample(user: dict = Depends(require_user)):
    t = Tournament(user_id=user["user_id"], **sample_tournament())
    res = await db.tournaments.insert_one(t.to_mongo())
    for s in SAMPLE_SCENARIOS:
        sc = Scenario(user_id=user["user_id"], tournament_id=str(res.inserted_id), name=s["name"], outcomes=s["outcomes"])
        await db.scenarios.insert_one(sc.to_mongo())
    t.id = str(res.inserted_id)
    return t.model_dump()


@api.post("/tournaments")
async def create_tournament(body: TournamentIn, user: dict = Depends(require_user)):
    t = Tournament(user_id=user["user_id"], **body.model_dump(exclude={"auto_round_robin"}))
    res = await db.tournaments.insert_one(t.to_mongo())
    t.id = str(res.inserted_id)
    return t.model_dump()


@api.get("/tournaments/{tid}")
async def read_tournament(tid: str, user: dict = Depends(require_user)):
    return (await get_tournament(tid, user)).model_dump()


@api.put("/tournaments/{tid}")
async def update_tournament(tid: str, body: TournamentIn, user: dict = Depends(require_user)):
    cur = await get_tournament(tid, user)
    data = body.model_dump(exclude={"auto_round_robin"})
    t = Tournament(**{**data, "id": cur.id, "user_id": cur.user_id, "is_sample": cur.is_sample,
                      "created_at": cur.created_at, "updated_at": now_iso()})
    await db.tournaments.replace_one({"_id": oid(tid), "user_id": user["user_id"]}, t.to_mongo())
    return t.model_dump()


@api.delete("/tournaments/{tid}")
async def delete_tournament(tid: str, user: dict = Depends(require_user)):
    res = await db.tournaments.delete_one({"_id": oid(tid), "user_id": user["user_id"]})
    if not res.deleted_count:
        raise HTTPException(404, "Tournament not found")
    await db.scenarios.delete_many({"tournament_id": tid, "user_id": user["user_id"]})
    return {"deleted": True}


@api.post("/tournaments/{tid}/simulate")
async def simulate(tid: str, body: SimRequest, user: dict = Depends(require_user)):
    t = await get_tournament(tid, user)
    return engine.simulate(engine_dict(t), outcomes_dict(body.outcomes))


@api.post("/tournaments/{tid}/threshold")
async def threshold(tid: str, body: ThresholdRequest, user: dict = Depends(require_user)):
    t = await get_tournament(tid, user)
    ids = {tm.id for tm in t.teams}
    if body.team_id not in ids or body.rival_id not in ids or body.team_id == body.rival_id:
        raise HTTPException(400, "Pick two different teams from this tournament")
    return engine.threshold(engine_dict(t), outcomes_dict(body.outcomes), body.team_id, body.rival_id, body.par, body.fixture_id)


@api.post("/tournaments/{tid}/export")
async def export(tid: str, body: ExportRequest, user: dict = Depends(require_user)):
    t = await get_tournament(tid, user)
    td = engine_dict(t)
    oc = outcomes_dict(body.outcomes)
    sim = engine.simulate(td, oc)
    names = {tm.id: tm.code for tm in t.teams}
    picks = []
    for f in t.fixtures:
        if f.id in oc and f.status == "upcoming":
            o = oc[f.id]
            if o["result"] == "nr":
                desc = "No result"
            elif o["mode"] == "chase":
                desc = f"{names.get(o['winner'])} win chasing {o['par'] + 1} in {o['chase_overs']} ov"
            else:
                desc = f"{names.get(o['winner'])} win by {o['margin']} runs (defending {o['par']})"
            picks.append({"fixture": f"{names[f.team_a]} vs {names[f.team_b]}", "outcome": desc})
    slug = re.sub(r"[^a-z0-9]+", "-", body.scenario_name.lower()).strip("-") or "scenario"
    if body.format == "json":
        payload = {"tournament": t.name, "scenario": body.scenario_name, "generated_at": now_iso(),
                   "rules": {"overs": t.overs_per_innings, "qualify": t.qualify_count, "h2h": t.use_h2h},
                   "what_if": picks, "summary": sim["summary"],
                   "standings": [{k: (round(v, 3) if isinstance(v, float) else v) for k, v in r.items()
                                  if k not in ("balls_faced", "balls_bowled", "color")} for r in sim["rows"]]}
        return {"filename": f"nrr-lab-{slug}.json", "content": json.dumps(payload, indent=2)}
    lines = [f"NRR LAB  |  {t.name}", f"Scenario: {body.scenario_name}", f"Generated: {now_iso()[:19]} UTC", "",
             "WHAT-IF PICKS"] + ([f"  - {p['fixture']}: {p['outcome']}" for p in picks] or ["  (none - actual results only)"])
    lines += ["", f"{'#':<3}{'TEAM':<6}{'P':>3}{'W':>3}{'L':>3}{'NR':>4}{'PTS':>5}{'NRR':>9}{'dNRR':>9}  STATUS"]
    for r in sim["rows"]:
        lines.append(f"{r['rank']:<3}{r['code']:<6}{r['played']:>3}{r['won']:>3}{r['lost']:>3}{r['nr']:>4}{r['points']:>5}"
                     f"{r['nrr']:>+9.3f}{r['nrr_delta']:>+9.3f}  {r['status'].upper()}")
    lines += ["", f"Top {t.qualify_count} qualify. Tie-breakers: Points > Wins > NRR" + (" > Head-to-head" if t.use_h2h else "")]
    return {"filename": f"nrr-lab-{slug}.txt", "content": "\n".join(lines)}


@api.get("/tournaments/{tid}/scenarios")
async def list_scenarios(tid: str, user: dict = Depends(require_user)):
    await get_tournament(tid, user)
    docs = await db.scenarios.find({"tournament_id": tid, "user_id": user["user_id"]}).sort("created_at", -1).to_list(200)
    return [Scenario.from_mongo(d).model_dump() for d in docs]


@api.post("/tournaments/{tid}/scenarios")
async def create_scenario(tid: str, body: ScenarioIn, user: dict = Depends(require_user)):
    await get_tournament(tid, user)
    sc = Scenario(user_id=user["user_id"], tournament_id=tid, **body.model_dump())
    res = await db.scenarios.insert_one(sc.to_mongo())
    sc.id = str(res.inserted_id)
    return sc.model_dump()


@api.put("/scenarios/{sid}")
async def update_scenario(sid: str, body: ScenarioIn, user: dict = Depends(require_user)):
    res = await db.scenarios.update_one({"_id": oid(sid), "user_id": user["user_id"]},
                                        {"$set": {"name": body.name, "notes": body.notes, "outcomes": outcomes_dict(body.outcomes)}})
    if not res.matched_count:
        raise HTTPException(404, "Scenario not found")
    return Scenario.from_mongo(await db.scenarios.find_one({"_id": oid(sid)})).model_dump()


@api.delete("/scenarios/{sid}")
async def delete_scenario(sid: str, user: dict = Depends(require_user)):
    res = await db.scenarios.delete_one({"_id": oid(sid), "user_id": user["user_id"]})
    if not res.deleted_count:
        raise HTTPException(404, "Scenario not found")
    return {"deleted": True}


app.include_router(api)
app.include_router(clerk_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


@app.on_event("startup")
async def start_index_build():
    app.state.index_task = asyncio.create_task(ensure_indexes())


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()

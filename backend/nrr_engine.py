"""Pure NRR / standings / qualification engine (no DB access)."""
from functools import cmp_to_key
from itertools import product

MAX_ENUM_FIXTURES = 9


def to_balls(overs) -> int:
    s = str(overs).strip()
    whole, _, part = s.partition(".")
    return int(whole or 0) * 6 + (int(part[0]) if part else 0)


def balls_to_overs(balls: int) -> str:
    return f"{balls // 6}.{balls % 6}"


def synth_result(fixture: dict, oc: dict, quota: int) -> dict | None:
    """Turn a what-if outcome into a concrete scorecard."""
    if oc.get("result") == "nr":
        return {"nr": True}
    winner = oc.get("winner")
    if winner not in (fixture["team_a"], fixture["team_b"]):
        return None
    loser = fixture["team_b"] if winner == fixture["team_a"] else fixture["team_a"]
    par = max(1, int(oc.get("par") or 280))
    full = f"{quota}.0"
    if oc.get("mode") == "chase":
        balls = min(max(1, to_balls(oc.get("chase_overs") or "45.0")), quota * 6)
        return {"batting_first": loser,
                "inn1": {"runs": par, "overs": full, "all_out": False},
                "inn2": {"runs": par + 1, "overs": balls_to_overs(balls), "all_out": False}}
    margin = min(max(1, int(oc.get("margin") or 1)), par)
    return {"batting_first": winner,
            "inn1": {"runs": par, "overs": full, "all_out": False},
            "inn2": {"runs": par - margin, "overs": full, "all_out": True}}


def effective_results(t: dict, outcomes: dict) -> list[dict]:
    quota = t["overs_per_innings"]
    out = []
    for f in t["fixtures"]:
        sim = False
        if f["status"] == "no_result":
            res = {"nr": True}
        elif f["status"] == "completed" and f.get("result"):
            res = f["result"]
        elif f["status"] == "upcoming" and f["id"] in outcomes:
            res = synth_result(f, outcomes[f["id"]], quota)
            sim = True
            if res is None:
                continue
        else:
            continue
        out.append({"fixture": f, "res": res, "simulated": sim})
    return out


def winner_of(f: dict, res: dict):
    if res.get("nr"):
        return None
    bat1 = res["batting_first"]
    bat2 = f["team_b"] if bat1 == f["team_a"] else f["team_a"]
    r1, r2 = res["inn1"]["runs"], res["inn2"]["runs"]
    if r2 > r1:
        return bat2
    if r1 > r2:
        return bat1
    return "tie"


def _blank(team):
    return {"team_id": team["id"], "name": team["name"], "code": team["code"], "color": team.get("color", "#64748b"),
            "played": 0, "won": 0, "lost": 0, "tied": 0, "nr": 0, "points": 0,
            "runs_for": 0, "balls_faced": 0, "runs_against": 0, "balls_bowled": 0}


def _add_innings(stats, bat, bowl, inn, quota):
    faced = quota * 6 if inn.get("all_out") else to_balls(inn["overs"])
    stats[bat]["runs_for"] += inn["runs"]
    stats[bat]["balls_faced"] += faced
    stats[bowl]["runs_against"] += inn["runs"]
    stats[bowl]["balls_bowled"] += faced


def nrr_of(s) -> float:
    rf = s["runs_for"] / (s["balls_faced"] / 6) if s["balls_faced"] else 0.0
    ra = s["runs_against"] / (s["balls_bowled"] / 6) if s["balls_bowled"] else 0.0
    return rf - ra


def compute_rows(t: dict, outcomes: dict) -> list[dict]:
    quota, pw, pnr = t["overs_per_innings"], t["points_win"], t["points_nr"]
    stats = {tm["id"]: _blank(tm) for tm in t["teams"]}
    h2h = {}
    for item in effective_results(t, outcomes):
        f, res = item["fixture"], item["res"]
        a, b = f["team_a"], f["team_b"]
        if a not in stats or b not in stats:
            continue
        for x in (a, b):
            stats[x]["played"] += 1
        w = winner_of(f, res)
        if w is None or w == "tie":
            key = "nr" if w is None else "tied"
            for x in (a, b):
                stats[x][key] += 1
                stats[x]["points"] += pnr
                h2h[(x, b if x == a else a)] = h2h.get((x, b if x == a else a), 0) + pnr
        else:
            lose = b if w == a else a
            stats[w]["won"] += 1
            stats[w]["points"] += pw
            stats[lose]["lost"] += 1
            h2h[(w, lose)] = h2h.get((w, lose), 0) + pw
        if w is not None:
            bat1 = res["batting_first"]
            bat2 = b if bat1 == a else a
            _add_innings(stats, bat1, bat2, res["inn1"], quota)
            _add_innings(stats, bat2, bat1, res["inn2"], quota)
    rows = list(stats.values())
    for r in rows:
        r["nrr"] = nrr_of(r)

    def cmp(x, y):
        for k in ("points", "won"):
            if x[k] != y[k]:
                return -1 if x[k] > y[k] else 1
        if abs(x["nrr"] - y["nrr"]) > 1e-9:
            return -1 if x["nrr"] > y["nrr"] else 1
        if t.get("use_h2h"):
            hx, hy = h2h.get((x["team_id"], y["team_id"]), 0), h2h.get((y["team_id"], x["team_id"]), 0)
            if hx != hy:
                return -1 if hx > hy else 1
        return -1 if x["name"] < y["name"] else (1 if x["name"] > y["name"] else 0)

    rows.sort(key=cmp_to_key(cmp))
    for i, r in enumerate(rows):
        r["rank"] = i + 1
        r["overs_faced"] = balls_to_overs(r["balls_faced"])
        r["overs_bowled"] = balls_to_overs(r["balls_bowled"])
    return rows


def remaining_fixtures(t: dict, outcomes: dict) -> list[dict]:
    return [f for f in t["fixtures"] if f["status"] == "upcoming" and f["id"] not in outcomes]


def qualification_status(t: dict, rows: list[dict], remaining: list[dict]) -> dict:
    q, pw, pnr = t["qualify_count"], t["points_win"], t["points_nr"]
    ids = [r["team_id"] for r in rows]
    if not remaining:
        return {r["team_id"]: ("qualified" if r["rank"] <= q else "eliminated") for r in rows}
    base_p = {r["team_id"]: r["points"] for r in rows}
    base_w = {r["team_id"]: r["won"] for r in rows}
    if len(remaining) > MAX_ENUM_FIXTURES:
        rem = {i: 0 for i in ids}
        for f in remaining:
            rem[f["team_a"]] = rem.get(f["team_a"], 0) + 1
            rem[f["team_b"]] = rem.get(f["team_b"], 0) + 1
        mx = {i: base_p[i] + pw * rem[i] for i in ids}
        out = {}
        for i in ids:
            if sum(1 for j in ids if j != i and base_p[j] > mx[i]) >= q:
                out[i] = "eliminated"
            elif sum(1 for j in ids if j != i and mx[j] >= base_p[i]) < q:
                out[i] = "qualified"
            else:
                out[i] = "contention"
        return out
    always_in = {i: True for i in ids}
    always_out = {i: True for i in ids}
    for combo in product(("a", "b", "nr"), repeat=len(remaining)):
        p, w = dict(base_p), dict(base_w)
        for f, c in zip(remaining, combo):
            if c == "nr":
                p[f["team_a"]] += pnr
                p[f["team_b"]] += pnr
            else:
                win = f["team_a"] if c == "a" else f["team_b"]
                p[win] += pw
                w[win] += 1
        for i in ids:
            ki = (p[i], w[i])
            ahead = sum(1 for j in ids if j != i and (p[j], w[j]) > ki)
            tied = sum(1 for j in ids if j != i and (p[j], w[j]) == ki)
            if ahead + tied >= q:
                always_in[i] = False
            if ahead < q:
                always_out[i] = False
    return {i: "qualified" if always_in[i] else ("eliminated" if always_out[i] else "contention") for i in ids}


def simulate(t: dict, outcomes: dict) -> dict:
    valid = {k: v for k, v in outcomes.items()
             if any(f["id"] == k and f["status"] == "upcoming" for f in t["fixtures"])}
    actual = compute_rows(t, {})
    rows = compute_rows(t, valid)
    remaining = remaining_fixtures(t, valid)
    status = qualification_status(t, rows, remaining)
    actual_map = {r["team_id"]: r for r in actual}
    for r in rows:
        a = actual_map[r["team_id"]]
        r["actual_nrr"] = a["nrr"]
        r["nrr_delta"] = r["nrr"] - a["nrr"]
        r["actual_rank"] = a["rank"]
        r["rank_change"] = a["rank"] - r["rank"]
        r["points_delta"] = r["points"] - a["points"]
        r["status"] = status[r["team_id"]]
    q = t["qualify_count"]
    cutoff = rows[q - 1] if len(rows) >= q else None
    return {
        "rows": rows,
        "summary": {
            "total_fixtures": len(t["fixtures"]),
            "completed": sum(1 for f in t["fixtures"] if f["status"] != "upcoming"),
            "upcoming": sum(1 for f in t["fixtures"] if f["status"] == "upcoming"),
            "simulated": len(valid),
            "undecided": len(remaining),
            "cutoff_points": cutoff["points"] if cutoff else None,
            "cutoff_nrr": cutoff["nrr"] if cutoff else None,
            "cutoff_team": cutoff["code"] if cutoff else None,
        },
    }


def threshold(t: dict, outcomes: dict, team_id: str, rival_id: str, par: int, fixture_id: str | None) -> dict:
    quota = t["overs_per_innings"]
    ups = [f for f in t["fixtures"] if f["status"] == "upcoming" and team_id in (f["team_a"], f["team_b"])]
    fx = next((f for f in ups if f["id"] == fixture_id), ups[0] if ups else None)
    if not fx:
        return {"available": False, "reason": "This team has no upcoming fixture left."}
    opp = fx["team_b"] if fx["team_a"] == team_id else fx["team_a"]
    base = {k: v for k, v in outcomes.items() if k != fx["id"]}

    def standing(oc):
        rows = {r["team_id"]: r for r in compute_rows(t, oc)}
        return rows[team_id], rows[rival_id]

    cur_t, cur_r = standing(base)

    def with_oc(o):
        return {**base, fx["id"]: o}

    win_min_t, win_min_r = standing(with_oc({"result": "win", "winner": team_id, "mode": "defend", "par": par, "margin": 1}))
    defend = None
    for m in range(1, par + 1):
        st, sr = standing(with_oc({"result": "win", "winner": team_id, "mode": "defend", "par": par, "margin": m}))
        if st["nrr"] > sr["nrr"]:
            defend = {"margin": m, "team_nrr": st["nrr"], "rival_nrr": sr["nrr"], "opp_score": par - m}
            break
    chase = None
    for b in range(quota * 6, 0, -1):
        o = {"result": "win", "winner": team_id, "mode": "chase", "par": par, "chase_overs": balls_to_overs(b)}
        st, sr = standing(with_oc(o))
        if st["nrr"] > sr["nrr"]:
            chase = {"overs": balls_to_overs(b), "balls_to_spare": quota * 6 - b, "team_nrr": st["nrr"], "rival_nrr": sr["nrr"]}
            break
    pts_after = win_min_t["points"]
    if pts_after > win_min_r["points"]:
        note = "A win of any margin puts you ahead of the rival on points; NRR becomes secondary."
    elif pts_after < win_min_r["points"]:
        note = "Even with a win the rival stays ahead on points, so NRR alone cannot lift you above them."
    elif win_min_t["won"] != win_min_r["won"]:
        note = "Points level after a win, but the wins count decides before NRR."
    else:
        note = "Points and wins level after a win: NRR decides the order."
    return {
        "available": True,
        "fixture_id": fx["id"],
        "opponent_id": opp,
        "par": par,
        "target": par + 1,
        "quota": quota,
        "current": {"team_nrr": cur_t["nrr"], "rival_nrr": cur_r["nrr"], "team_points": cur_t["points"], "rival_points": cur_r["points"]},
        "after_win": {"team_points": pts_after, "rival_points": win_min_r["points"]},
        "defend": defend,
        "chase": chase,
        "note": note,
    }

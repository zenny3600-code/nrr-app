import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Crosshair, Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { errMsg, fmtNrr } from "@/lib/api";

const TeamSelect = ({ value, onChange, teams, testId, exclude }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger className="bg-slate-950 border-slate-700" data-testid={testId}><SelectValue placeholder="Pick team" /></SelectTrigger>
    <SelectContent className="bg-slate-900 border-slate-700">
      {teams.filter((t) => t.id !== exclude).map((t) => <SelectItem key={t.id} value={t.id}>{t.code} · {t.name}</SelectItem>)}
    </SelectContent>
  </Select>
);

function Result({ r, teamMap, me, rival, onApply }) {
  if (!r.available) return <p className="text-sm text-slate-400 panel p-4">{r.reason}</p>;
  const opp = teamMap[r.opponent_id];
  return (
    <div className="space-y-4" data-testid="threshold-calculation-result">
      <div className="panel p-4 num text-sm grid grid-cols-2 gap-3">
        <div><p className="eyebrow">{me.code} now</p><p className="mt-1">{r.current.team_points} pts · {fmtNrr(r.current.team_nrr)}</p></div>
        <div><p className="eyebrow">{rival.code} now</p><p className="mt-1">{r.current.rival_points} pts · {fmtNrr(r.current.rival_nrr)}</p></div>
      </div>
      <p className="text-xs text-slate-400">Next match: <b className="text-slate-200">{me.code} vs {opp?.code}</b>. {r.note}</p>
      <div className="panel p-4 border-l-4 border-l-cyan-500">
        <p className="eyebrow">Batting first · scoring {r.par}</p>
        {r.defend ? (
          <>
            <p className="num text-2xl font-bold mt-2" data-testid="threshold-defend-margin">Win by ≥ {r.defend.margin} runs</p>
            <p className="text-xs text-slate-400 num mt-1">Restrict {opp?.code} to {r.defend.opp_score} → {me.code} {fmtNrr(r.defend.team_nrr)} vs {rival.code} {fmtNrr(r.defend.rival_nrr)}</p>
            <Button size="sm" variant="outline" className="mt-3 border-slate-700" onClick={() => onApply("defend", r.defend.margin)} data-testid="btn-apply-threshold-scenario">Apply to fixture</Button>
          </>
        ) : <p className="text-sm text-rose-400 mt-2" data-testid="threshold-defend-margin">Not possible by run margin alone with this score.</p>}
      </div>
      <div className="panel p-4 border-l-4 border-l-emerald-500">
        <p className="eyebrow">Chasing {r.target}</p>
        {r.chase ? (
          <>
            <p className="num text-2xl font-bold mt-2" data-testid="threshold-chase-overs">Within {r.chase.overs} overs</p>
            <p className="text-xs text-slate-400 num mt-1">{r.chase.balls_to_spare} balls to spare → {me.code} {fmtNrr(r.chase.team_nrr)} vs {rival.code} {fmtNrr(r.chase.rival_nrr)}</p>
            <Button size="sm" variant="outline" className="mt-3 border-slate-700" onClick={() => onApply("chase", r.chase.overs)} data-testid="btn-apply-threshold-chase">Apply to fixture</Button>
          </>
        ) : <p className="text-sm text-rose-400 mt-2" data-testid="threshold-chase-overs">Even a first-ball chase is not enough.</p>}
      </div>
    </div>
  );
}

export default function ThresholdSheet({ open, onOpenChange, tour, teamMap, outcomes, api, setOutcome }) {
  const teams = tour.teams;
  const [me, setMe] = useState("");
  const [rival, setRival] = useState("");
  const [par, setPar] = useState(280);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const myFixtures = useMemo(() => tour.fixtures.filter((f) => f.status === "upcoming" && [f.team_a, f.team_b].includes(me)), [tour, me]);

  useEffect(() => { setMe(""); setRival(""); setRes(null); }, [tour.id]);

  const run = async () => {
    if (!me || !rival) return toast.error("Pick your team and a rival");
    setBusy(true);
    try {
      const r = await api("post", `/tournaments/${tour.id}/threshold`, { team_id: me, rival_id: rival, par, outcomes });
      setRes(r);
      toast.success("Threshold calculated");
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const apply = (mode, value) => {
    setOutcome(res.fixture_id, { result: "win", winner: me, mode, par: res.par, margin: mode === "defend" ? value : 20, chase_overs: mode === "chase" ? value : "45.0" });
    toast.success("Applied to the what-if fixture");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="bg-slate-900 border-slate-800 w-full sm:max-w-md overflow-y-auto" data-testid="threshold-finder-drawer">
        <SheetHeader>
          <SheetTitle className="font-display flex items-center gap-2"><Crosshair className="w-5 h-5 text-cyan-400" />Target Threshold Finder</SheetTitle>
          <SheetDescription>Margin needed in your next match to finish above a rival on NRR, given the current what-if picks.</SheetDescription>
        </SheetHeader>
        <div className="space-y-3 mt-6">
          <label className="eyebrow">My team</label>
          <TeamSelect value={me} onChange={(v) => { setMe(v); setRes(null); }} teams={teams} testId="select-threshold-my-team" />
          <label className="eyebrow block pt-1">Rival to overtake</label>
          <TeamSelect value={rival} onChange={(v) => { setRival(v); setRes(null); }} teams={teams} exclude={me} testId="select-threshold-target-rival" />
          <label className="eyebrow block pt-1">Assumed first-innings score</label>
          <Input type="number" value={par} min={1} max={600} onChange={(e) => { setPar(Math.max(1, Math.min(600, +e.target.value || 1))); setRes(null); }}
            className="bg-slate-950 border-slate-700 num" data-testid="input-threshold-par" />
          {me && !myFixtures.length && <p className="text-xs text-amber-400">This team has no upcoming fixture.</p>}
          <Button className="w-full mt-2" onClick={run} disabled={busy} data-testid="btn-run-threshold">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Find threshold"}
          </Button>
        </div>
        {res && <div className="mt-6"><Result r={res} teamMap={teamMap} me={teamMap[me]} rival={teamMap[rival]} onApply={apply} /></div>}
      </SheetContent>
    </Sheet>
  );
}

import { RotateCcw, CloudRain } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { defaultOutcome, toBalls, ballsToOvers } from "@/lib/api";

const btn = "flex-1 h-10 rounded-lg border text-sm font-semibold num transition-[background-color,border-color,color,transform] active:scale-[0.97]";
const on = "bg-cyan-500 text-slate-950 border-cyan-400";
const off = "bg-slate-950/60 border-slate-700 text-slate-300 hover:border-cyan-500/50 hover:text-white";

function MarginControls({ f, oc, teamMap, quota, onChange }) {
  const winner = teamMap[oc.winner];
  const loserId = oc.winner === f.team_a ? f.team_b : f.team_a;
  const set = (patch) => onChange({ ...oc, ...patch });
  const maxB = quota * 6;
  const balls = Math.min(Math.max(1, toBalls(oc.chase_overs)), maxB);
  return (
    <div className="mt-4 space-y-4 border-t border-slate-800 pt-4">
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-400 shrink-0">Batting first</span>
        <Select value={oc.mode === "defend" ? oc.winner : loserId} onValueChange={(v) => set({ mode: v === oc.winner ? "defend" : "chase" })}>
          <SelectTrigger className="h-8 bg-slate-950 border-slate-700 text-xs" data-testid={`select-batting-first-${f.id}`}><SelectValue /></SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-700">
            <SelectItem value={oc.winner}>{winner?.code} (defends)</SelectItem>
            <SelectItem value={loserId}>{teamMap[loserId]?.code} (sets target)</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-slate-400 shrink-0">Score</span>
        <Input type="number" min={1} max={600} value={oc.par} onChange={(e) => set({ par: Math.max(1, Math.min(600, +e.target.value || 1)), margin: Math.min(oc.margin, Math.max(1, +e.target.value || 1)) })}
          className="h-8 w-20 bg-slate-950 border-slate-700 num text-xs" data-testid={`input-par-score-${f.id}`} />
      </div>
      {oc.mode === "defend" ? (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400">{winner?.code} win by</span>
            <div className="flex items-center gap-1.5">
              <Input type="number" min={1} max={oc.par} value={oc.margin} onChange={(e) => set({ margin: Math.max(1, Math.min(oc.par, +e.target.value || 1)) })}
                className="h-7 w-16 bg-slate-950 border-slate-700 num text-xs text-right" data-testid={`input-custom-runs-${f.id}`} />
              <span className="text-xs text-slate-400">runs</span>
            </div>
          </div>
          <Slider min={1} max={Math.min(oc.par, 250)} step={1} value={[Math.min(oc.margin, 250)]} onValueChange={([v]) => set({ margin: v })} data-testid={`slider-runs-margin-${f.id}`} />
          <p className="text-[11px] text-slate-500 mt-2 num">{winner?.code} {oc.par} ({quota}.0) · {teamMap[loserId]?.code} {oc.par - oc.margin} (all out → {quota}.0)</p>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400">Chase {oc.par + 1} in</span>
            <div className="flex items-center gap-1.5">
              <Input value={oc.chase_overs} onChange={(e) => set({ chase_overs: e.target.value })}
                onBlur={() => set({ chase_overs: ballsToOvers(balls) })}
                className="h-7 w-16 bg-slate-950 border-slate-700 num text-xs text-right" data-testid={`input-custom-overs-${f.id}`} />
              <span className="text-xs text-slate-400">overs</span>
            </div>
          </div>
          <Slider min={60} max={maxB} step={1} value={[balls]} onValueChange={([v]) => set({ chase_overs: ballsToOvers(v) })} data-testid={`slider-chase-overs-${f.id}`} />
          <p className="text-[11px] text-slate-500 mt-2 num">{maxB - balls} balls to spare · {teamMap[loserId]?.code} {oc.par} ({quota}.0)</p>
        </div>
      )}
    </div>
  );
}

export default function FixtureCard({ f, teamMap, oc, quota, onChange }) {
  const A = teamMap[f.team_a], B = teamMap[f.team_b];
  const isWin = (id) => oc?.result === "win" && oc.winner === id;
  const pick = (id) => onChange(oc?.result === "win" ? { ...oc, winner: id } : defaultOutcome(id));
  return (
    <div className={`panel p-4 transition-colors ${oc ? "border-cyan-500/40" : "hover:border-slate-700"}`} data-testid={`fixture-card-${f.id}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 num font-bold">
          <span className="w-1.5 h-4 rounded-sm" style={{ background: A?.color }} />{A?.code}
          <span className="text-slate-600 text-xs font-normal">vs</span>
          <span className="w-1.5 h-4 rounded-sm" style={{ background: B?.color }} />{B?.code}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500">{f.venue}</span>
          <button className="p-1.5 rounded-md text-slate-500 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-30"
            disabled={!oc} onClick={() => onChange(null)} data-testid={`btn-reset-fixture-${f.id}`} title="Reset fixture">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="flex gap-2">
        <button className={`${btn} ${isWin(f.team_a) ? on : off}`} onClick={() => pick(f.team_a)} data-testid={`btn-winner-team-a-${f.id}`}>{A?.code} win</button>
        <button className={`${btn} ${oc?.result === "nr" ? "bg-slate-200 text-slate-900 border-slate-100" : off} flex items-center justify-center gap-1`}
          onClick={() => onChange({ ...defaultOutcome(null), result: "nr", winner: null })} data-testid={`btn-no-result-${f.id}`}>
          <CloudRain className="w-3.5 h-3.5" />NR
        </button>
        <button className={`${btn} ${isWin(f.team_b) ? on : off}`} onClick={() => pick(f.team_b)} data-testid={`btn-winner-team-b-${f.id}`}>{B?.code} win</button>
      </div>
      {oc?.result === "win" && <MarginControls f={f} oc={oc} teamMap={teamMap} quota={quota} onChange={onChange} />}
      {oc?.result === "nr" && <p className="text-[11px] text-slate-500 mt-3">Abandoned: 1 point each, NRR untouched.</p>}
    </div>
  );
}

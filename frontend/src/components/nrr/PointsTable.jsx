import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { fmtNrr } from "@/lib/api";

const PILL = {
  qualified: "bg-emerald-500/20 text-emerald-400 border-emerald-500/50",
  contention: "bg-amber-500/15 text-amber-400 border-amber-500/40",
  eliminated: "bg-red-500/10 text-red-400 border-red-500/30",
};
const LABEL = { qualified: "Qualified", contention: "Contention", eliminated: "Eliminated" };

export const StatusPill = ({ status, testId }) => (
  <span className={`inline-flex text-[10px] sm:text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full border ${PILL[status]}`} data-testid={testId}>
    {LABEL[status]}
  </span>
);

export const DeltaBadge = ({ value, testId }) => {
  const zero = Math.abs(value) < 0.0005;
  const cls = zero ? "bg-slate-400/10 text-slate-400 border-slate-400/25"
    : value > 0 ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40" : "bg-rose-500/15 text-rose-400 border-rose-500/40";
  return <span className={`num text-xs px-2 py-0.5 rounded-md border ${cls}`} data-testid={testId}>{zero ? "±0.000" : fmtNrr(value)}</span>;
};

const RankShift = ({ n }) => {
  if (!n) return <Minus className="w-3 h-3 text-slate-600" />;
  const Up = n > 0;
  return (
    <span className={`flex items-center num text-[10px] ${Up ? "text-emerald-400" : "text-rose-400"}`}>
      {Up ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}{Math.abs(n)}
    </span>
  );
};

const H = ["#", "Team", "P", "W", "L", "NR", "Pts", "For", "Against", "NRR", "Δ NRR", "Status"];

function Row({ r, q }) {
  const inZone = r.rank <= q;
  return (
    <tr className={`group transition-colors hover:bg-slate-800/50 ${r.rank === q ? "border-b-2 border-dashed border-cyan-500/50" : "border-b border-slate-800"}`}
      data-testid={`table-row-team-${r.team_id}`}>
      <td className={`pl-4 pr-2 py-3 ${inZone ? "border-l-4 border-emerald-500" : "border-l-4 border-transparent"}`}>
        <div className="flex items-center gap-2 num text-sm" data-testid={`cell-rank-${r.team_id}`}>{r.rank}<RankShift n={r.rank_change} /></div>
      </td>
      <td className="px-2 py-3 sticky left-0 bg-slate-900 group-hover:bg-slate-800/90 sm:static sm:bg-transparent">
        <div className="flex items-center gap-2.5" data-testid={`cell-team-name-${r.team_id}`}>
          <span className="w-2.5 h-6 rounded-sm" style={{ background: r.color }} />
          <span className="font-bold num text-sm">{r.code}</span>
          <span className="hidden md:inline text-slate-400 text-sm truncate max-w-[110px]">{r.name}</span>
        </div>
      </td>
      {[r.played, r.won, r.lost, r.nr + (r.tied || 0)].map((v, i) => <td key={i} className="px-2 py-3 text-center num text-sm text-slate-300">{v}</td>)}
      <td className="px-2 py-3 text-center num text-base font-bold" data-testid={`cell-points-${r.team_id}`}>
        <span key={r.points} className="pulse-num rounded px-1">{r.points}</span>
      </td>
      <td className="px-2 py-3 text-right num text-xs text-slate-400 whitespace-nowrap">{r.runs_for}/{r.overs_faced}</td>
      <td className="px-2 py-3 text-right num text-xs text-slate-400 whitespace-nowrap">{r.runs_against}/{r.overs_bowled}</td>
      <td className={`px-2 py-3 text-right num text-sm font-semibold ${r.nrr >= 0 ? "text-emerald-400" : "text-rose-400"}`} data-testid={`cell-nrr-${r.team_id}`}>
        <span key={r.nrr.toFixed(4)} className="pulse-num rounded px-1">{fmtNrr(r.nrr)}</span>
      </td>
      <td className="px-2 py-3 text-right"><DeltaBadge value={r.nrr_delta} testId={`cell-nrr-delta-${r.team_id}`} /></td>
      <td className="px-3 py-3 text-right"><StatusPill status={r.status} testId={`cell-status-pill-${r.team_id}`} /></td>
    </tr>
  );
}

export default function PointsTable({ sim, tour }) {
  return (
    <section className="panel shadow-2xl overflow-hidden fade-up" data-testid="points-table-container" style={{ animationDelay: "80ms" }}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
        <div>
          <h3 className="font-display font-bold text-lg">Points Table</h3>
          <p className="text-xs text-slate-500">Points → Wins → NRR{tour.use_h2h ? " → Head-to-head" : ""} · dashed line = qualification cut</p>
        </div>
        <span className="eyebrow hidden sm:block">Δ vs actuals</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px]">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50">
              {H.map((h, i) => (
                <th key={h} className={`eyebrow py-2.5 ${i === 0 ? "pl-5 text-left" : i === 1 ? "px-2 text-left" : i < 7 ? "px-2 text-center" : "px-2 text-right"} ${i === 11 ? "pr-3" : ""}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sim ? sim.rows.map((r) => <Row key={r.team_id} r={r} q={tour.qualify_count} />) : (
              <tr><td colSpan={12} className="py-10 text-center text-slate-500 text-sm">Computing…</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

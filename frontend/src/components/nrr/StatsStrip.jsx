import { fmtNrr } from "@/lib/api";

const Stat = ({ label, value, sub, testId, tone }) => (
  <div className="px-5 py-4 border-slate-800 [&:not(:first-child)]:border-l">
    <p className="eyebrow">{label}</p>
    <p className={`num font-bold text-2xl sm:text-3xl tracking-tight mt-1 ${tone || "text-slate-100"}`} data-testid={testId}>{value}</p>
    {sub && <p className="text-xs text-slate-500 mt-0.5 num">{sub}</p>}
  </div>
);

export default function StatsStrip({ tour, sim, activeName }) {
  const s = sim?.summary;
  return (
    <section className="fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <p className="eyebrow text-cyan-400">{tour.format} · {tour.overs_per_innings} overs · Top {tour.qualify_count} qualify</p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight mt-1" data-testid="tournament-title">{tour.name}</h1>
        </div>
        <span className="text-xs num px-3 py-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/10 text-cyan-300" data-testid="active-scenario-name">
          Viewing: {activeName}
        </span>
      </div>
      <div className="panel grid grid-cols-2 md:grid-cols-5 overflow-hidden [&>*:nth-child(3)]:border-l-0 md:[&>*:nth-child(3)]:border-l">
        <Stat label="Fixtures" value={s?.total_fixtures ?? "–"} testId="stat-total-fixtures" />
        <Stat label="Completed" value={s?.completed ?? "–"} testId="stat-completed" />
        <Stat label="Remaining" value={s?.upcoming ?? "–"} sub={s ? `${s.undecided} undecided` : ""} testId="stat-remaining" />
        <Stat label="Simulated" value={s?.simulated ?? "–"} tone="text-cyan-300" testId="stat-simulated" />
        <Stat label={`Cut-off (#${tour.qualify_count})`} value={s ? `${s.cutoff_points} pts` : "–"}
          sub={s ? `${s.cutoff_team} · NRR ${fmtNrr(s.cutoff_nrr)}` : ""} testId="stat-cutoff" />
      </div>
    </section>
  );
}

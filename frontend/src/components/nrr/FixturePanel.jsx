import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import FixtureCard from "@/components/nrr/FixtureCard";

const scoreLine = (inn, quota) => `${inn.runs}${inn.all_out ? " a/o" : ""} (${inn.overs}${inn.all_out && inn.overs !== `${quota}.0` ? ` → ${quota}.0` : ""})`;

function ResultRow({ f, teamMap, quota }) {
  const A = teamMap[f.team_a], B = teamMap[f.team_b];
  if (f.status === "no_result") {
    return (
      <div className="panel p-3.5 flex items-center justify-between" data-testid={`result-row-${f.id}`}>
        <span className="num text-sm font-bold">{A?.code} v {B?.code}</span>
        <span className="text-xs uppercase tracking-wider text-slate-400">No result · 1 pt each</span>
      </div>
    );
  }
  const r = f.result;
  const bat1 = teamMap[r.batting_first];
  const bat2 = r.batting_first === f.team_a ? B : A;
  const w = r.inn2.runs > r.inn1.runs ? bat2 : r.inn1.runs > r.inn2.runs ? bat1 : null;
  const margin = !w ? "Tied" : w === bat1 ? `${w.code} won by ${r.inn1.runs - r.inn2.runs} runs` : `${w.code} won with ${quota * 6 - toBallsSafe(r.inn2.overs)} balls left`;
  return (
    <div className="panel p-3.5" data-testid={`result-row-${f.id}`}>
      <div className="flex items-center justify-between num text-sm">
        <span><b>{bat1?.code}</b> <span className="text-slate-400">{scoreLine(r.inn1, quota)}</span></span>
        <span><b>{bat2?.code}</b> <span className="text-slate-400">{scoreLine(r.inn2, quota)}</span></span>
      </div>
      <p className="text-xs text-cyan-300/80 mt-1.5">{margin}{f.venue ? ` · ${f.venue}` : ""}</p>
    </div>
  );
}

const toBallsSafe = (o) => { const [a, b] = String(o).split("."); return (+a || 0) * 6 + (+(b || 0)); };

export default function FixturePanel({ tour, teamMap, outcomes, setOutcome }) {
  const upcoming = tour.fixtures.filter((f) => f.status === "upcoming");
  const done = tour.fixtures.filter((f) => f.status !== "upcoming");
  return (
    <section className="fade-up" style={{ animationDelay: "140ms" }}>
      <Tabs defaultValue="whatif">
        <TabsList className="w-full bg-slate-900 border border-slate-800 h-11">
          <TabsTrigger value="whatif" className="flex-1 data-[state=active]:bg-slate-800" data-testid="tab-what-if">What-If ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="results" className="flex-1 data-[state=active]:bg-slate-800" data-testid="tab-results">Results ({done.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="whatif" className="space-y-3 mt-4">
          {upcoming.length === 0 && <p className="text-sm text-slate-500 panel p-5">No remaining fixtures. Add some in the editor.</p>}
          {upcoming.map((f) => (
            <FixtureCard key={f.id} f={f} teamMap={teamMap} oc={outcomes[f.id]} quota={tour.overs_per_innings}
              onChange={(oc) => setOutcome(f.id, oc)} />
          ))}
        </TabsContent>
        <TabsContent value="results" className="space-y-2.5 mt-4">
          {done.map((f) => <ResultRow key={f.id} f={f} teamMap={teamMap} quota={tour.overs_per_innings} />)}
          <p className="text-[11px] text-slate-500 px-1">"→ {tour.overs_per_innings}.0" marks an all-out innings counted as the full quota for NRR.</p>
        </TabsContent>
      </Tabs>
    </section>
  );
}

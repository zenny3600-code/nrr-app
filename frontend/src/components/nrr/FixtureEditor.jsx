import { Plus, Shuffle, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const inp = "bg-slate-950 border-slate-700 h-8 text-xs";

const Pick = ({ value, onChange, items, testId, w = "w-24" }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger className={`${inp} ${w}`} data-testid={testId}><SelectValue /></SelectTrigger>
    <SelectContent className="bg-slate-900 border-slate-700">
      {items.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
    </SelectContent>
  </Select>
);

function InningsInput({ label, inn, onChange, testId }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[11px] text-slate-400 w-14 shrink-0">{label}</span>
      <Input type="number" className={`${inp} w-16 num`} value={inn.runs} onChange={(e) => onChange({ ...inn, runs: +e.target.value })} data-testid={`${testId}-runs`} />
      <Input className={`${inp} w-16 num`} value={inn.overs} onChange={(e) => onChange({ ...inn, overs: e.target.value })} data-testid={`${testId}-overs`} />
      <label className="flex items-center gap-1 text-[11px] text-slate-400">
        <Checkbox checked={inn.all_out} onCheckedChange={(v) => onChange({ ...inn, all_out: !!v })} data-testid={`${testId}-allout`} />all out
      </label>
    </div>
  );
}

const newResult = (f, quota) => ({ batting_first: f.team_a, inn1: { runs: 250, overs: `${quota}.0`, all_out: false }, inn2: { runs: 220, overs: `${quota}.0`, all_out: true } });

function FixtureRow({ f, i, d, upd, del }) {
  const teams = d.teams.map((t) => [t.id, t.code]);
  const setStatus = (status) => upd({ status, result: status === "completed" ? f.result || newResult(f, d.overs_per_innings) : null });
  const bat2 = f.result && (f.result.batting_first === f.team_a ? f.team_b : f.team_a);
  const code = (id) => d.teams.find((t) => t.id === id)?.code;
  return (
    <div className="panel p-3 space-y-2.5" data-testid={`editor-fixture-row-${i}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Pick value={f.team_a} onChange={(v) => upd({ team_a: v, result: f.result && { ...f.result, batting_first: f.result.batting_first === f.team_a ? v : f.result.batting_first } })} items={teams} testId={`editor-fixture-a-${i}`} />
        <span className="text-xs text-slate-500">vs</span>
        <Pick value={f.team_b} onChange={(v) => upd({ team_b: v, result: f.result && { ...f.result, batting_first: f.result.batting_first === f.team_b ? v : f.result.batting_first } })} items={teams} testId={`editor-fixture-b-${i}`} />
        <Pick value={f.status} onChange={setStatus} w="w-32" testId={`editor-fixture-status-${i}`}
          items={[["upcoming", "Upcoming"], ["completed", "Completed"], ["no_result", "No result"]]} />
        <Input className={`${inp} w-28`} placeholder="Venue" value={f.venue || ""} onChange={(e) => upd({ venue: e.target.value })} />
        <Button variant="ghost" size="icon" className="ml-auto h-8 w-8" onClick={del} data-testid={`editor-fixture-delete-${i}`}><Trash2 className="w-4 h-4" /></Button>
      </div>
      {f.status === "completed" && f.result && (
        <div className="space-y-1.5 pl-1 border-l-2 border-cyan-500/40 ml-1 pl-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">Batting first</span>
            <Pick value={f.result.batting_first} onChange={(v) => upd({ result: { ...f.result, batting_first: v } })}
              items={[[f.team_a, code(f.team_a)], [f.team_b, code(f.team_b)]]} testId={`editor-fixture-bat1-${i}`} />
          </div>
          <InningsInput label={`${code(f.result.batting_first)} inn`} inn={f.result.inn1} onChange={(inn1) => upd({ result: { ...f.result, inn1 } })} testId={`editor-fixture-inn1-${i}`} />
          <InningsInput label={`${code(bat2)} inn`} inn={f.result.inn2} onChange={(inn2) => upd({ result: { ...f.result, inn2 } })} testId={`editor-fixture-inn2-${i}`} />
        </div>
      )}
    </div>
  );
}

export default function FixtureEditor({ d, set, uid }) {
  const upd = (i, patch) => set({ fixtures: d.fixtures.map((f, j) => (j === i ? { ...f, ...patch } : f)) });
  const add = () => set({ fixtures: [...d.fixtures, { id: uid(), team_a: d.teams[0].id, team_b: d.teams[1].id, status: "upcoming", venue: "", result: null }] });
  const roundRobin = () => {
    const existing = new Set(d.fixtures.map((f) => [f.team_a, f.team_b].sort().join("|")));
    const extra = [];
    d.teams.forEach((a, i) => d.teams.slice(i + 1).forEach((b) => {
      if (!existing.has([a.id, b.id].sort().join("|"))) extra.push({ id: uid(), team_a: a.id, team_b: b.id, status: "upcoming", venue: "", result: null });
    }));
    set({ fixtures: [...d.fixtures, ...extra] });
  };
  return (
    <div className="space-y-2.5">
      <p className="text-xs text-slate-500">Scores: runs and overs (e.g. 46.2). Tick "all out" if bowled out — NRR then counts the full quota.</p>
      {d.fixtures.map((f, i) => <FixtureRow key={f.id} f={f} i={i} d={d} upd={(p) => upd(i, p)} del={() => set({ fixtures: d.fixtures.filter((_, j) => j !== i) })} />)}
      <div className="flex gap-2">
        <Button variant="outline" className="border-slate-700 gap-1" onClick={add} data-testid="editor-add-fixture"><Plus className="w-4 h-4" />Add fixture</Button>
        <Button variant="outline" className="border-slate-700 gap-1" onClick={roundRobin} data-testid="editor-round-robin"><Shuffle className="w-4 h-4" />Fill round-robin</Button>
      </div>
    </div>
  );
}

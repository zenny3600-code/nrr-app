import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { errMsg } from "@/lib/api";
import FixtureEditor from "@/components/nrr/FixtureEditor";

const uid = () => Math.random().toString(36).slice(2, 10);
const PALETTE = ["#3B82F6", "#EAB308", "#EF4444", "#22C55E", "#A855F7", "#F97316", "#14B8A6", "#EC4899"];

const blank = () => ({
  name: "My Custom Group", format: "ODI", overs_per_innings: 50, qualify_count: 2, points_win: 2, points_nr: 1, use_h2h: true,
  teams: ["Team A", "Team B", "Team C", "Team D"].map((n, i) => ({ id: uid(), name: n, code: n.slice(-1).padStart(3, "T"), color: PALETTE[i] })),
  fixtures: [],
});

const Field = ({ label, children }) => <label className="block space-y-1.5"><span className="eyebrow">{label}</span>{children}</label>;
const inp = "bg-slate-950 border-slate-700";

function Settings({ d, set }) {
  const num = (k) => (e) => set({ [k]: +e.target.value });
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="sm:col-span-2"><Field label="Tournament name"><Input className={inp} value={d.name} onChange={(e) => set({ name: e.target.value })} data-testid="editor-input-name" /></Field></div>
      <Field label="Overs per innings"><Input type="number" className={`${inp} num`} value={d.overs_per_innings} onChange={num("overs_per_innings")} data-testid="editor-input-overs" /></Field>
      <Field label="Teams that qualify"><Input type="number" className={`${inp} num`} value={d.qualify_count} onChange={num("qualify_count")} data-testid="editor-input-qualify" /></Field>
      <Field label="Points for a win"><Input type="number" className={`${inp} num`} value={d.points_win} onChange={num("points_win")} data-testid="editor-input-points-win" /></Field>
      <Field label="Points for no result / tie"><Input type="number" className={`${inp} num`} value={d.points_nr} onChange={num("points_nr")} data-testid="editor-input-points-nr" /></Field>
      <div className="sm:col-span-2 flex items-center justify-between panel p-4">
        <div><p className="text-sm font-semibold">Head-to-head tie-breaker</p><p className="text-xs text-slate-500">Applied after Points → Wins → NRR</p></div>
        <Switch checked={d.use_h2h} onCheckedChange={(v) => set({ use_h2h: v })} data-testid="editor-switch-h2h" />
      </div>
    </div>
  );
}

function Teams({ d, set }) {
  const upd = (i, patch) => set({ teams: d.teams.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  const del = (id) => set({ teams: d.teams.filter((t) => t.id !== id), fixtures: d.fixtures.filter((f) => f.team_a !== id && f.team_b !== id) });
  const add = () => set({ teams: [...d.teams, { id: uid(), name: `Team ${d.teams.length + 1}`, code: `T${d.teams.length + 1}`, color: PALETTE[d.teams.length % 8] }] });
  return (
    <div className="space-y-2">
      {d.teams.map((t, i) => (
        <div key={t.id} className="flex items-center gap-2" data-testid={`editor-team-row-${i}`}>
          <input type="color" value={t.color} onChange={(e) => upd(i, { color: e.target.value })} className="w-9 h-9 rounded bg-transparent border border-slate-700 cursor-pointer" />
          <Input className={`${inp} flex-1`} value={t.name} onChange={(e) => upd(i, { name: e.target.value })} data-testid={`editor-team-name-${i}`} />
          <Input className={`${inp} w-20 num uppercase`} maxLength={6} value={t.code} onChange={(e) => upd(i, { code: e.target.value.toUpperCase() })} data-testid={`editor-team-code-${i}`} />
          <Button variant="ghost" size="icon" onClick={() => del(t.id)} disabled={d.teams.length <= 2} data-testid={`editor-team-delete-${i}`}><Trash2 className="w-4 h-4" /></Button>
        </div>
      ))}
      <Button variant="outline" className="border-slate-700 gap-1" onClick={add} disabled={d.teams.length >= 16} data-testid="editor-add-team"><Plus className="w-4 h-4" />Add team</Button>
    </div>
  );
}

export default function EditorDialog({ open, onOpenChange, tour, api, onSaved, onDelete }) {
  const isNew = !tour;
  const [d, setD] = useState(() => (tour ? JSON.parse(JSON.stringify(tour)) : blank()));
  const [busy, setBusy] = useState(false);
  const set = (patch) => setD((x) => ({ ...x, ...patch }));

  const save = async () => {
    setBusy(true);
    try {
      const body = { ...d, auto_round_robin: isNew && d.fixtures.length === 0 };
      const t = isNew ? await api("post", "/tournaments", body) : await api("put", `/tournaments/${tour.id}`, body);
      toast.success(isNew ? "Tournament created" : "Tournament saved");
      onSaved(t, isNew);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const del = async () => {
    if (!window.confirm(`Delete "${tour.name}" and its scenarios?`)) return;
    try { await onDelete(); toast.success("Tournament deleted"); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="tournament-editor-modal">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{isNew ? "New tournament" : "Edit tournament"}</DialogTitle>
          <DialogDescription>{isNew ? "Leave fixtures empty to auto-generate a full round-robin." : "Change teams, fixtures and completed scorecards."}</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="settings">
          <TabsList className="bg-slate-950 border border-slate-800">
            <TabsTrigger value="settings" data-testid="editor-tab-settings">Settings</TabsTrigger>
            <TabsTrigger value="teams" data-testid="editor-tab-teams">Teams ({d.teams.length})</TabsTrigger>
            <TabsTrigger value="fixtures" data-testid="editor-tab-fixtures">Fixtures ({d.fixtures.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="settings" className="mt-5"><Settings d={d} set={set} /></TabsContent>
          <TabsContent value="teams" className="mt-5"><Teams d={d} set={set} /></TabsContent>
          <TabsContent value="fixtures" className="mt-5"><FixtureEditor d={d} set={set} uid={uid} /></TabsContent>
        </Tabs>
        <div className="flex items-center justify-between gap-2 pt-4 border-t border-slate-800">
          {!isNew ? <Button variant="ghost" className="text-rose-400 hover:text-rose-300" onClick={del} data-testid="editor-delete-tournament">Delete</Button> : <span />}
          <div className="flex gap-2">
            <Button variant="outline" className="border-slate-700" onClick={() => onOpenChange(false)} data-testid="editor-cancel">Cancel</Button>
            <Button onClick={save} disabled={busy} data-testid="editor-save">{isNew ? "Create" : "Save changes"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

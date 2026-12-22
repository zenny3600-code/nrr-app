import { useState } from "react";
import { toast } from "sonner";
import { FileJson, FileText, FolderOpen, RotateCcw, Save, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { errMsg } from "@/lib/api";

export default function ScenarioSheet({ open, onOpenChange, tour, api, scenarios, reload, outcomes, activeName, onLoad, onReset, onExport, onSavedAs }) {
  const [name, setName] = useState("");
  const count = Object.keys(outcomes).length;

  const save = async () => {
    if (!name.trim()) return toast.error("Give the scenario a name");
    try {
      await api("post", `/tournaments/${tour.id}/scenarios`, { name: name.trim(), outcomes });
      onSavedAs(name.trim());
      setName("");
      await reload();
      toast.success("Scenario saved");
    } catch (e) { toast.error(errMsg(e)); }
  };

  const remove = async (s) => {
    try { await api("delete", `/scenarios/${s.id}`); await reload(); toast.success(`Deleted "${s.name}"`); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="bg-slate-900 border-slate-800 w-full sm:max-w-md overflow-y-auto" data-testid="scenarios-sheet">
        <SheetHeader>
          <SheetTitle className="font-display flex items-center gap-2"><FolderOpen className="w-5 h-5 text-cyan-400" />Scenarios</SheetTitle>
          <SheetDescription>Viewing <b className="text-slate-200">{activeName}</b> · {count} what-if pick{count === 1 ? "" : "s"}</SheetDescription>
        </SheetHeader>
        <div className="mt-6 space-y-2">
          <p className="eyebrow">Save current sandbox</p>
          <div className="flex gap-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. India sweep" maxLength={60}
              className="bg-slate-950 border-slate-700" data-testid="input-scenario-name" onKeyDown={(e) => e.key === "Enter" && save()} />
            <Button onClick={save} data-testid="btn-save-scenario"><Save className="w-4 h-4" /></Button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 mt-4">
          <Button variant="outline" size="sm" className="border-slate-700 gap-1" onClick={onReset} data-testid="btn-sheet-reset-actuals"><RotateCcw className="w-3.5 h-3.5" />Actuals</Button>
          <Button variant="outline" size="sm" className="border-slate-700 gap-1" onClick={() => onExport("json")} data-testid="btn-sheet-export-json"><FileJson className="w-3.5 h-3.5" />JSON</Button>
          <Button variant="outline" size="sm" className="border-slate-700 gap-1" onClick={() => onExport("text")} data-testid="btn-sheet-export-text"><FileText className="w-3.5 h-3.5" />Text</Button>
        </div>
        <p className="eyebrow mt-8 mb-3">Saved presets ({scenarios.length})</p>
        <div className="space-y-2">
          {scenarios.length === 0 && <p className="text-sm text-slate-500">No saved scenarios yet.</p>}
          {scenarios.map((s) => (
            <div key={s.id} className={`panel p-3.5 flex items-center gap-3 transition-colors ${activeName === s.name ? "border-cyan-500/50" : "hover:border-slate-700"}`} data-testid={`scenario-item-${s.id}`}>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{s.name}</p>
                <p className="text-[11px] text-slate-500 num">{Object.keys(s.outcomes).length} picks · {s.created_at.slice(0, 10)}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => { onLoad(s); toast.success(`Loaded "${s.name}"`); }} data-testid={`btn-load-scenario-${s.id}`}>Load</Button>
              <button className="p-2 text-slate-500 hover:text-rose-400 transition-colors" onClick={() => remove(s)} data-testid={`btn-delete-scenario-${s.id}`}>
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

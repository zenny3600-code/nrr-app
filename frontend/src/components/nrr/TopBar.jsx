import { Activity, BookOpen, Download, FolderOpen, Pencil, Plus, RotateCcw, Target } from "lucide-react";
import { UserButton } from "@clerk/react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const IconBtn = ({ icon: Icon, label, onClick, testId, accent }) => (
  <Button variant={accent ? "default" : "outline"} size="sm" onClick={onClick} data-testid={testId}
    className={`gap-1.5 ${accent ? "" : "bg-slate-900 border-slate-700 hover:bg-slate-800"}`}>
    <Icon className="w-4 h-4" /><span className="hidden xl:inline">{label}</span>
  </Button>
);

export default function TopBar({ list, tid, onSelect, onReset, onExport, onOpen }) {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-3">
        <div className="flex items-center gap-2 font-display font-black text-lg shrink-0" data-testid="app-logo-brand">
          <Activity className="w-5 h-5 text-cyan-400" /><span className="hidden sm:inline">NRR<span className="text-cyan-400">Lab</span></span>
        </div>
        <Select value={tid || ""} onValueChange={onSelect}>
          <SelectTrigger className="w-[150px] sm:w-[240px] bg-slate-900 border-slate-700 h-9" data-testid="select-tournament">
            <SelectValue placeholder="Tournament" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-700">
            {list.map((t) => <SelectItem key={t.id} value={t.id} data-testid={`tournament-option-${t.id}`}>{t.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={() => onOpen("create", true)} data-testid="btn-new-tournament" title="New tournament">
          <Plus className="w-4 h-4" />
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2">
            <IconBtn icon={Pencil} label="Edit" onClick={() => onOpen("editor", true)} testId="btn-open-tournament-editor" />
            <IconBtn icon={BookOpen} label="How NRR works" onClick={() => onOpen("explainer", true)} testId="btn-open-nrr-explainer" />
            <IconBtn icon={RotateCcw} label="Reset" onClick={onReset} testId="btn-reset-all-simulations" />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="bg-slate-900 border-slate-700 gap-1.5" data-testid="btn-export-standings">
                <Download className="w-4 h-4" /><span className="hidden xl:inline">Export</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-slate-900 border-slate-700" align="end">
              <DropdownMenuItem onClick={() => onExport("json")} data-testid="export-json-item">Scenario summary (JSON)</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport("text")} data-testid="export-text-item">Scenario summary (Text)</DropdownMenuItem>
              <div className="md:hidden">
                <DropdownMenuItem onClick={() => onOpen("editor", true)} data-testid="mobile-edit-item">Edit tournament</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onOpen("explainer", true)} data-testid="mobile-explainer-item">How NRR works</DropdownMenuItem>
                <DropdownMenuItem onClick={onReset} data-testid="mobile-reset-item">Reset to actuals</DropdownMenuItem>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
          <IconBtn icon={FolderOpen} label="Scenarios" onClick={() => onOpen("scenarios", true)} testId="btn-open-scenarios-sheet" />
          <IconBtn icon={Target} label="Threshold" onClick={() => onOpen("threshold", true)} testId="btn-open-threshold-finder" accent />
          <div className="pl-1" data-testid="user-menu"><UserButton /></div>
        </div>
      </div>
    </header>
  );
}

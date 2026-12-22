import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useApi, errMsg, downloadText } from "@/lib/api";
import TopBar from "@/components/nrr/TopBar";
import StatsStrip from "@/components/nrr/StatsStrip";
import PointsTable from "@/components/nrr/PointsTable";
import FixturePanel from "@/components/nrr/FixturePanel";
import ThresholdSheet from "@/components/nrr/ThresholdSheet";
import ScenarioSheet from "@/components/nrr/ScenarioSheet";
import ExplainerDialog from "@/components/nrr/ExplainerDialog";
import EditorDialog from "@/components/nrr/EditorDialog";

export default function Dashboard() {
  const api = useApi();
  const [list, setList] = useState([]);
  const [tid, setTid] = useState(null);
  const [tour, setTour] = useState(null);
  const [outcomes, setOutcomes] = useState({});
  const [sim, setSim] = useState(null);
  const [scenarios, setScenarios] = useState([]);
  const [activeName, setActiveName] = useState("Actual results");
  const [open, setOpen] = useState({ threshold: false, scenarios: false, explainer: false, editor: false, create: false });
  const reqId = useRef(0);

  const setPanel = (k, v) => setOpen((o) => ({ ...o, [k]: v }));

  const loadList = useCallback(async (selectId) => {
    try {
      const l = await api("get", "/tournaments");
      setList(l);
      setTid((cur) => selectId || cur || l[0]?.id || null);
    } catch (e) { toast.error(errMsg(e)); }
  }, [api]);

  useEffect(() => { loadList(); }, [loadList]);

  useEffect(() => {
    if (!tid) return;
    let stale = false;
    setOutcomes({}); setActiveName("Actual results"); setSim(null);
    Promise.all([api("get", `/tournaments/${tid}`), api("get", `/tournaments/${tid}/scenarios`)])
      .then(([t, s]) => { if (!stale) { setTour(t); setScenarios(s); } })
      .catch((e) => !stale && toast.error(errMsg(e)));
    return () => { stale = true; };
  }, [tid, api]);

  useEffect(() => {
    if (!tour) return;
    const id = ++reqId.current;
    const h = setTimeout(() => {
      api("post", `/tournaments/${tour.id}/simulate`, { outcomes })
        .then((r) => id === reqId.current && setSim(r))
        .catch((e) => toast.error(errMsg(e)));
    }, 90);
    return () => clearTimeout(h);
  }, [tour, outcomes, api]);

  const teamMap = useMemo(() => Object.fromEntries((tour?.teams || []).map((t) => [t.id, t])), [tour]);

  const setOutcome = (fid, oc) => setOutcomes((o) => {
    const n = { ...o };
    if (oc) n[fid] = oc; else delete n[fid];
    return n;
  });

  const resetAll = () => { setOutcomes({}); setActiveName("Actual results"); toast.success("Reset to actual results"); };

  const exportAs = async (format) => {
    try {
      const r = await api("post", `/tournaments/${tour.id}/export`, { outcomes, format, scenario_name: activeName });
      downloadText(r.filename, r.content);
      toast.success(`Exported ${r.filename}`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const reloadScenarios = async () => setScenarios(await api("get", `/tournaments/${tour.id}/scenarios`));

  const onSaved = async (t, isNew) => {
    setPanel("editor", false); setPanel("create", false);
    if (isNew) { await loadList(t.id); setTid(t.id); }
    else { setTour(t); setList((l) => l.map((x) => (x.id === t.id ? { ...x, name: t.name } : x))); }
  };

  const onDelete = async () => {
    await api("delete", `/tournaments/${tour.id}`);
    setPanel("editor", false); setTid(null); setTour(null);
    await loadList();
  };

  if (!tour) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400 num text-sm" data-testid="dashboard-loading">Loading tournament…</div>;
  }

  return (
    <div className="min-h-screen relative z-10" data-testid="dashboard">
      <TopBar
        list={list} tid={tid} onSelect={setTid} activeName={activeName}
        onReset={resetAll} onExport={exportAs} onOpen={setPanel}
      />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <StatsStrip tour={tour} sim={sim} activeName={activeName} />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 xl:col-span-8 space-y-6">
            <PointsTable sim={sim} tour={tour} />
          </div>
          <div className="lg:col-span-5 xl:col-span-4">
            <FixturePanel tour={tour} teamMap={teamMap} outcomes={outcomes} setOutcome={setOutcome} />
          </div>
        </div>
      </main>
      <ThresholdSheet open={open.threshold} onOpenChange={(v) => setPanel("threshold", v)} tour={tour} teamMap={teamMap}
        outcomes={outcomes} api={api} setOutcome={setOutcome} />
      <ScenarioSheet open={open.scenarios} onOpenChange={(v) => setPanel("scenarios", v)} tour={tour} api={api}
        scenarios={scenarios} reload={reloadScenarios} outcomes={outcomes} activeName={activeName}
        onLoad={(s) => { setOutcomes(s.outcomes); setActiveName(s.name); }} onReset={resetAll} onExport={exportAs}
        onSavedAs={setActiveName} />
      <ExplainerDialog open={open.explainer} onOpenChange={(v) => setPanel("explainer", v)} quota={tour.overs_per_innings} />
      {open.editor && <EditorDialog open onOpenChange={(v) => setPanel("editor", v)} tour={tour} api={api} onSaved={onSaved} onDelete={onDelete} />}
      {open.create && <EditorDialog open onOpenChange={(v) => setPanel("create", v)} tour={null} api={api} onSaved={onSaved} />}
    </div>
  );
}

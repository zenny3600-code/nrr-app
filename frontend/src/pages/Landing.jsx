import { useNavigate } from "react-router-dom";
import { Activity, ArrowRight, Calculator, GitBranch, Save, Target } from "lucide-react";
import { Button } from "@/components/ui/button";

const BG = "https://images.unsplash.com/photo-1594470117722-de4b9a02ebed?crop=entropy&cs=srgb&fm=jpg&q=85&w=2000";

const FEATURES = [
  { icon: Calculator, title: "Exact NRR engine", text: "Ball-accurate overs, all-out = full 50-over quota, no-results handled." },
  { icon: GitBranch, title: "What-if controls", text: "Pick winners, margins or chase overs and watch the table re-rank live." },
  { icon: Target, title: "Threshold finder", text: "The exact margin your team needs to overtake a rival on NRR." },
  { icon: Save, title: "Saved scenarios", text: "Store named presets, reset to actuals, export JSON or text." },
];

const PREVIEW = [
  ["1", "IND", "6", "+0.507", "q"], ["2", "ENG", "4", "+0.474", "c"], ["3", "AUS", "3", "+0.214", "c"], ["4", "SA", "2", "-0.167", "c"],
];

export default function Landing() {
  const nav = useNavigate();
  return (
    <div className="min-h-screen relative overflow-hidden">
      <img src={BG} alt="Stadium under floodlights" className="absolute inset-0 w-full h-full object-cover opacity-25" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/90 to-slate-950" />
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 h-16">
        <div className="flex items-center gap-2 font-display font-black text-xl" data-testid="app-logo-brand">
          <Activity className="w-5 h-5 text-cyan-400" /> NRR<span className="text-cyan-400">Lab</span>
        </div>
        <Button variant="ghost" onClick={() => nav("/sign-in")} data-testid="btn-auth-login">Sign in</Button>
      </header>
      <main className="relative z-10 max-w-6xl mx-auto px-6 sm:px-10 pt-16 sm:pt-24 pb-20 grid lg:grid-cols-12 gap-12 items-end">
        <div className="lg:col-span-7 fade-up">
          <p className="eyebrow text-cyan-400">What-if qualification simulator · ODI groups</p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight mt-4 leading-[1.02]">
            Who goes through?<br /><span className="text-cyan-400">Run the numbers.</span>
          </h1>
          <p className="mt-6 text-slate-300 max-w-xl text-base">
            NRR Lab recomputes the points table, net run rate and qualification picture the moment you change a result.
            Built for group stages like the Champions Trophy and World Cup.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" className="rounded-full px-7" onClick={() => nav("/sign-up")} data-testid="landing-get-started-btn">
              Open the lab <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
            <Button size="lg" variant="outline" className="rounded-full px-7 bg-slate-900/60" onClick={() => nav("/sign-in")} data-testid="landing-sign-in-btn">
              I have an account
            </Button>
          </div>
        </div>
        <div className="lg:col-span-5 panel p-5 backdrop-blur-xl fade-up" style={{ animationDelay: "120ms" }}>
          <p className="eyebrow mb-3">Live standings · Top 2 qualify</p>
          {PREVIEW.map(([r, c, p, n, s], i) => (
            <div key={c} className={`flex items-center gap-4 py-2.5 num text-sm ${i === 1 ? "border-b border-dashed border-cyan-500/40" : "border-b border-slate-800"}`}>
              <span className="w-4 text-slate-500">{r}</span>
              <span className="font-bold w-12">{c}</span>
              <span className="w-6 text-right">{p}</span>
              <span className={`flex-1 text-right ${n.startsWith("+") ? "text-emerald-400" : "text-rose-400"}`}>{n}</span>
              <span className={`text-[10px] uppercase px-2 py-0.5 rounded-full border ${s === "q" ? "text-emerald-400 border-emerald-500/50" : "text-amber-400 border-amber-500/40"}`}>{s === "q" ? "In" : "Live"}</span>
            </div>
          ))}
        </div>
      </main>
      <section className="relative z-10 max-w-6xl mx-auto px-6 sm:px-10 pb-24 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {FEATURES.map((f, i) => (
          <div key={f.title} className="panel p-5 fade-up hover:border-cyan-500/40 transition-colors" style={{ animationDelay: `${200 + i * 80}ms` }}>
            <f.icon className="w-5 h-5 text-cyan-400" />
            <h3 className="font-display font-bold mt-4">{f.title}</h3>
            <p className="text-sm text-slate-400 mt-1.5">{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

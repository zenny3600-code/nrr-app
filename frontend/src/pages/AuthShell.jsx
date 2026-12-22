import { Link } from "react-router-dom";
import { Activity } from "lucide-react";

const BG = "https://images.unsplash.com/photo-1594470117722-de4b9a02ebed?crop=entropy&cs=srgb&fm=jpg&q=80&w=1600";

export default function AuthShell({ children }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex relative flex-col justify-between p-12 overflow-hidden border-r border-slate-800">
        <img src={BG} alt="" className="absolute inset-0 w-full h-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/30" />
        <Link to="/" className="relative flex items-center gap-2 font-display font-black text-xl" data-testid="auth-brand-link">
          <Activity className="w-5 h-5 text-cyan-400" /> NRR<span className="text-cyan-400">Lab</span>
        </Link>
        <div className="relative max-w-md">
          <p className="eyebrow text-cyan-400">Qualification desk</p>
          <h2 className="font-display text-4xl font-black mt-3 leading-tight">Every run, every ball, every what-if.</h2>
          <p className="mt-4 text-slate-300 num text-sm">NRR = RS/OF − RC/OB</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">{children}</div>
    </div>
  );
}

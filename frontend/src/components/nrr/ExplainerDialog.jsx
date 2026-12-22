import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const Block = ({ title, children }) => (
  <div className="panel p-4">
    <p className="eyebrow text-cyan-400 mb-2">{title}</p>
    <div className="text-sm text-slate-300 space-y-1.5">{children}</div>
  </div>
);

export default function ExplainerDialog({ open, onOpenChange, quota }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-2xl max-h-[88vh] overflow-y-auto" data-testid="nrr-explainer-modal">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">How NRR is computed</DialogTitle>
          <DialogDescription>The exact rules the NRR Lab engine follows.</DialogDescription>
        </DialogHeader>
        <div className="panel p-5 text-center bg-slate-950">
          <p className="num text-base sm:text-lg">NRR = <span className="text-emerald-400">Runs Scored ÷ Overs Faced</span> − <span className="text-rose-400">Runs Conceded ÷ Overs Bowled</span></p>
          <p className="text-xs text-slate-500 mt-2">Summed across all completed matches in the tournament, not averaged per match.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <Block title="1 · Overs are balls">
            <p className="num">46.2 overs = 46 + 2/6 = 46.333</p>
            <p>The digit after the point counts balls (0–5), never decimals. The engine converts every figure to balls first.</p>
          </Block>
          <Block title={`2 · All-out = full ${quota}.0`}>
            <p>If a team is bowled out before its quota, its overs faced (and the opponent's overs bowled) count as the full {quota}.0 overs.</p>
            <p className="num text-xs text-slate-400">PAK 241 all out in 46.2 → 241 / {quota}.0</p>
          </Block>
          <Block title="3 · No result / abandoned">
            <p>Each side gets 1 point. Neither runs nor overs enter the NRR totals, even if some play happened.</p>
          </Block>
          <Block title="4 · Ties & tie-breakers">
            <p>A tied match gives 1 point each and both innings count for NRR.</p>
            <p className="num text-xs">Points → Wins → NRR → Head-to-head (when on)</p>
          </Block>
        </div>
        <Block title="Worked example · India (sample group)">
          <div className="num text-xs sm:text-sm space-y-1">
            <p>Scored: 287 (50.0) + 277 (48.1) + 249 (46.5) = <b>813 runs in 145.0 overs</b></p>
            <p>Conceded: 241 (all out → 50.0) + 276 (50.0) + 248 (50.0) = <b>765 runs in 150.0 overs</b></p>
            <p>813 ÷ 145.0 = 5.6069 · 765 ÷ 150.0 = 5.1000</p>
            <p className="text-emerald-400 font-bold">NRR = 5.6069 − 5.1000 = +0.507</p>
          </div>
        </Block>
        <Block title="What-if simulation assumptions">
          <p>Win batting first: winner scores the chosen total in {quota}.0 overs; loser is counted at total − margin over the full {quota}.0 (all out).</p>
          <p>Win chasing: loser sets the total in {quota}.0 overs; winner reaches total + 1 in the chosen overs.</p>
          <p>Qualification: every remaining undecided fixture is tried as win / loss / no-result. "Qualified" = top {"\u2009"}spot guaranteed on points and wins in every outcome; "Eliminated" = can't reach it in any; otherwise "Contention".</p>
        </Block>
      </DialogContent>
    </Dialog>
  );
}

export function getTierInfo(rating = 1000) {
  if (rating < 1000) return { name: 'Beginner', cls: 'bg-slate-700/50 text-slate-300 border-slate-600/50' };
  if (rating < 1300) return { name: 'Intermediate', cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' };
  if (rating < 1600) return { name: 'Advanced', cls: 'bg-violet-500/15 text-violet-300 border-violet-500/30' };
  if (rating < 1900) return { name: 'Expert', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
  return { name: 'Master', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30' };
}

export default function TierBadge({ rating = 1000 }) {
  const tier = getTierInfo(rating);
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono border ${tier.cls}`}>
      {tier.name}
    </span>
  );
}

const STATUS_STYLES = {
  Accepted: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Wrong Answer': 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  'Runtime Error': 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  'Time Limit Exceeded': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'Compilation Error': 'bg-red-500/15 text-red-400 border-red-500/30',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-700/40 text-slate-300 border-slate-600/40';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      {status}
    </span>
  );
}

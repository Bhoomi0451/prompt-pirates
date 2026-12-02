import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'No data found', description = '', action = null }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-2xl border border-slate-800/80 bg-[#111320]/60">
      <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400 mb-3">
        <Inbox className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-200">{title}</h3>
      {description && <p className="text-sm text-slate-400 mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

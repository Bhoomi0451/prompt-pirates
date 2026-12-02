export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="h-9 w-9 rounded-full border-2 border-violet-500/20 border-t-violet-500 animate-spin" />
      <p className="text-sm text-slate-400">{label}</p>
    </div>
  );
}

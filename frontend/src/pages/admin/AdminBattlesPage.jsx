import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import DifficultyBadge from '../../components/DifficultyBadge';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminBattlesPage() {
  const [battles, setBattles] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    adminService
      .getBattles(status ? { status } : {})
      .then((res) => setBattles(res.battles || []))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Battle Monitoring</h1>
          <p className="text-xs text-slate-400">Inspect active and completed 1v1 battles, winners, draws, and forfeits.</p>
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl bg-[#131522] border border-slate-800 text-xs text-white">
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="WAITING">WAITING</option>
          <option value="COMPLETED">COMPLETED</option>
        </select>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-500/10 text-rose-300 text-xs">{error}</div>}
      {loading ? (
        <LoadingSpinner label="Loading battles..." />
      ) : (
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0e101a] text-slate-400 uppercase">
                <th className="py-3 px-4">Battle ID</th>
                <th className="py-3 px-4">Participants</th>
                <th className="py-3 px-4">Question</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Winner / Reason</th>
                <th className="py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {battles.map((b) => (
                <tr key={b._id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4 font-mono text-slate-400">{b._id.slice(-8)}</td>
                  <td className="py-3 px-4 text-white">
                    {(b.participants || []).map((p) => p.userId?.username || 'User').join(' vs ')}
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-slate-200 mr-2">{b.problemId?.title}</span>
                    {b.problemId?.difficulty && <DifficultyBadge difficulty={b.problemId.difficulty} />}
                  </td>
                  <td className="py-3 px-4 font-mono text-cyan-400">{b.status}</td>
                  <td className="py-3 px-4 text-slate-300">
                    {b.isDraw ? 'Draw' : b.winnerId?.username || '—'} ({b.terminationReason || 'ongoing'})
                  </td>
                  <td className="py-3 px-4 text-slate-400">{formatDate(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

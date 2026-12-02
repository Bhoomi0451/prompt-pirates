import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminSubmissionsPage() {
  const [data, setData] = useState({ practiceSubmissions: [], battleSubmissions: [] });
  const [tab, setTab] = useState('battle');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminService
      .getSubmissions()
      .then((res) => setData(res))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading submissions..." />;

  const list = tab === 'battle' ? data.battleSubmissions : data.practiceSubmissions;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-white">Submission Management</h1>
        <div className="inline-flex rounded-xl bg-[#131522] border border-slate-800 p-1 text-xs">
          <button onClick={() => setTab('battle')} className={`px-3 py-1.5 rounded-lg font-semibold ${tab === 'battle' ? 'bg-violet-600 text-white' : 'text-slate-400'}`}>
            Battle ({data.battleSubmissions.length})
          </button>
          <button onClick={() => setTab('practice')} className={`px-3 py-1.5 rounded-lg font-semibold ${tab === 'practice' ? 'bg-violet-600 text-white' : 'text-slate-400'}`}>
            Practice ({data.practiceSubmissions.length})
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-500/10 text-rose-300 text-xs">{error}</div>}

      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-[#0e101a] text-slate-400 uppercase">
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Language</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Tests</th>
              <th className="py-3 px-4">Runtime</th>
              <th className="py-3 px-4">Submitted</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {list.map((s) => (
              <tr key={s._id} className="hover:bg-white/[0.02]">
                <td className="py-3 px-4 font-semibold text-white">{s.userId?.username || 'User'}</td>
                <td className="py-3 px-4 font-mono text-cyan-300">{s.language}</td>
                <td className="py-3 px-4"><StatusBadge status={s.submissionStatus || s.status} /></td>
                <td className="py-3 px-4 font-mono text-slate-300">{s.passedTestCases}/{s.totalTestCases}</td>
                <td className="py-3 px-4 font-mono text-slate-400">{s.executionTime} ms</td>
                <td className="py-3 px-4 text-slate-400">{formatDate(s.submittedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

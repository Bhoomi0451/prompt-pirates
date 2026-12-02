import { useEffect, useState } from 'react';
import { ShieldAlert, Check, X } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminViolationsPage() {
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadViolations = () => {
    setLoading(true);
    adminService
      .getViolations()
      .then((res) => setViolations(res.violations || []))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadViolations();
  }, []);

  const handleReview = async (id, reviewStatus) => {
    try {
      await adminService.reviewViolation(id, { reviewStatus, reviewNotes: `Marked ${reviewStatus} by admin` });
      loadViolations();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading violation reports..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-amber-400" /> Cheating & Violation Reports
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Note: Browser tab switches or focus losses are indicators for review and are not conclusive proof of cheating on their own.
        </p>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-500/10 text-rose-300 text-xs">{error}</div>}

      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-[#0e101a] text-slate-400 uppercase">
              <th className="py-3 px-4">Participant</th>
              <th className="py-3 px-4">Battle ID</th>
              <th className="py-3 px-4">Strike #</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Review Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {violations.map((v) => (
              <tr key={v._id} className="hover:bg-white/[0.02]">
                <td className="py-3 px-4 font-semibold text-white">{v.userId?.username || 'User'}</td>
                <td className="py-3 px-4 font-mono text-slate-400">{String(v.battleId?._id || v.battleId).slice(-8)}</td>
                <td className="py-3 px-4 font-mono text-amber-300">{v.violationCount}/3</td>
                <td className="py-3 px-4 font-mono text-slate-300">{v.violationType}</td>
                <td className="py-3 px-4 text-slate-400">{formatDate(v.timestamp)}</td>
                <td className="py-3 px-4 font-mono capitalize text-cyan-400">{v.reviewStatus || 'pending'}</td>
                <td className="py-3 px-4 text-right space-x-1.5">
                  <button onClick={() => handleReview(v._id, 'confirmed')} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/15 text-rose-300">
                    <Check className="w-3 h-3" /> Confirm
                  </button>
                  <button onClick={() => handleReview(v._id, 'dismissed')} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 text-slate-300">
                    <X className="w-3 h-3" /> Dismiss
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

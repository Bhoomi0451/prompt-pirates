import { useEffect, useState } from 'react';
import { Search, UserCheck, UserX, Eye } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import TierBadge from '../../components/TierBadge';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [error, setError] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (status) params.status = status;
      const res = await adminService.getUsers(params);
      setUsers(res.users || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadUsers, 200);
    return () => clearTimeout(t);
  }, [search, status]);

  const handleToggleStatus = async (u) => {
    const next = u.status === 'suspended' ? 'active' : 'suspended';
    try {
      await adminService.updateUserStatus(u._id, { status: next, reason: `Admin action: ${next}` });
      loadUsers();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const inspectUser = async (id) => {
    try {
      const res = await adminService.getUserDetail(id);
      setSelectedUser(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">User Management</h1>
        <p className="text-xs text-slate-400">Search accounts, inspect battle/interview history, and suspend or reactivate users.</p>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">{error}</div>}

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username or email..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#131522] border border-slate-800 text-xs text-white"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#131522] border border-slate-800 text-xs text-slate-200"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading users..." />
      ) : (
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0e101a] text-slate-400 uppercase">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">ELO / Tier</th>
                <th className="py-3 px-4">Battles (W/L)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-white">{u.username}</div>
                    <div className="text-slate-400">{u.email}</div>
                  </td>
                  <td className="py-3 px-4 font-mono">
                    <span className="text-cyan-400 mr-2">{u.rating}</span>
                    <TierBadge rating={u.rating} />
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-300">
                    {u.totalBattles} ({u.wins}W / {u.losses}L)
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${
                        u.status === 'suspended' ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {u.status || 'active'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400">{formatDate(u.createdAt)}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => inspectUser(u._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                    >
                      <Eye className="w-3.5 h-3.5" /> Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(u)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${
                        u.status === 'suspended'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {u.status === 'suspended' ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                      {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedUser && (
        <div className="rounded-2xl bg-[#131522] border border-cyan-500/30 p-5 space-y-3 text-xs">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-base font-bold text-white">
              User Detail: {selectedUser.user.username} ({selectedUser.user.rating} ELO)
            </h2>
            <button onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-white">
              Close ✕
            </button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 font-mono">
            <div className="p-3 rounded-xl bg-[#0b0d16]">Battles: {selectedUser.battles.length}</div>
            <div className="p-3 rounded-xl bg-[#0b0d16]">Practice Runs: {selectedUser.practiceSubmissions.length}</div>
            <div className="p-3 rounded-xl bg-[#0b0d16]">AI Interviews: {selectedUser.interviews.length}</div>
          </div>
        </div>
      )}
    </div>
  );
}

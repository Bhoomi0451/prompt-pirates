import { useEffect, useState } from 'react';
import { Users, Swords, Code2, ShieldAlert, Cpu, Trophy, Activity } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminService
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load admin analytics'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading platform telemetry..." />;
  if (error) return <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>;

  const s = data?.stats || {};
  const charts = data?.charts || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Platform Overview & Analytics</h1>
        <p className="text-xs text-slate-400 mt-0.5">Live metrics aggregated directly from MongoDB collections.</p>
      </div>

      {/* 10 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard title="Total Users" value={s.totalUsers} subtitle={`${s.activeUsers} active`} icon={Users} accent="cyan" />
        <StatCard title="Total Battles" value={s.totalBattles} subtitle={`${s.ongoingBattles} ongoing / ${s.completedBattles} done`} icon={Swords} accent="violet" />
        <StatCard title="Questions" value={s.totalQuestions} icon={Code2} accent="emerald" />
        <StatCard title="Submissions" value={s.totalSubmissions} subtitle={`${s.totalInterviews} AI interviews`} icon={Activity} accent="amber" />
        <StatCard title="Avg ELO / Violations" value={s.averageEloRating} subtitle={`${s.recordedViolations} violations`} icon={Trophy} accent="cyan" />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-white">User Growth & Battle Activity (7 Days)</h2>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-cyan-400 font-mono mb-2">New Users / Day</p>
              {(charts.userGrowth || []).length === 0 ? (
                <p className="text-slate-500">No registrations in window</p>
              ) : (
                charts.userGrowth.map((d) => (
                  <div key={d.date} className="flex justify-between py-1 border-b border-slate-800/60 font-mono">
                    <span className="text-slate-400">{d.date}</span>
                    <span className="text-white font-bold">{d.count}</span>
                  </div>
                ))
              )}
            </div>
            <div>
              <p className="text-violet-400 font-mono mb-2">Battles / Day</p>
              {(charts.battleActivity || []).length === 0 ? (
                <p className="text-slate-500">No battles in window</p>
              ) : (
                charts.battleActivity.map((d) => (
                  <div key={d.date} className="flex justify-between py-1 border-b border-slate-800/60 font-mono">
                    <span className="text-slate-400">{d.date}</span>
                    <span className="text-white font-bold">{d.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-white">Popular DSA Topics & Battle Outcomes</h2>
          <div className="space-y-2 text-xs">
            {(charts.popularTopics || []).map((t) => (
              <div key={t.topic} className="flex items-center justify-between">
                <span className="text-slate-300">{t.topic}</span>
                <span className="font-mono text-cyan-400">{t.count} submissions</span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-slate-800 flex flex-wrap gap-3 text-xs font-mono">
            {(charts.battleOutcomes || []).map((o) => (
              <span key={o.type} className="px-2.5 py-1 rounded-lg bg-[#0b0d16] border border-slate-800 text-slate-300 capitalize">
                {o.type}: <strong className="text-white">{o.count}</strong>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Users & Recent Battles */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-white">Recent User Registrations</h2>
          <div className="divide-y divide-slate-800/60 text-xs">
            {(data?.recentUsers || []).map((u) => (
              <div key={u._id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{u.username}</p>
                  <p className="text-slate-400">{u.email}</p>
                </div>
                <div className="text-right font-mono">
                  <div className="text-cyan-400">{u.rating} ELO</div>
                  <div className="text-[11px] text-slate-500">{formatDate(u.createdAt)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-white">Recent Completed Battles</h2>
          <div className="divide-y divide-slate-800/60 text-xs">
            {(data?.recentBattles || []).map((b) => (
              <div key={b._id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{b.problemId?.title || 'Challenge'}</p>
                  <p className="text-slate-400">
                    {(b.participants || []).map((p) => p.userId?.username).join(' vs ')}
                  </p>
                </div>
                <div className="text-right font-mono text-[11px] text-slate-400">
                  <div>{b.terminationReason}</div>
                  <div>{formatDate(b.endedAt)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

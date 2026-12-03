import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Swords,
  Trophy,
  Target,
  Activity,
  Code2,
  Terminal,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { userService } from '../services/userService';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import DifficultyBadge from '../components/DifficultyBadge';
import TierBadge from '../components/TierBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDate, extractErrorMessage } from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const [data, anaData] = await Promise.all([
          userService.getDashboard(),
          userService.getAnalytics(),
        ]);
        if (active) {
          setStats(data.stats);
          setAnalytics(anaData);
          setRecentActivity(data.recentActivity || []);
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load dashboard'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading your arena telemetry..." />;

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#161829] via-[#18162d] to-[#111b29] border border-violet-500/25 p-6 sm:p-8">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Commander Dashboard
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-3 flex-wrap">
              Welcome back, <span className="text-violet-400">{user?.username}</span>
              <TierBadge rating={stats?.rating ?? user?.rating ?? 1000} />
            </h1>
            <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
              Track your real-time arena rating, practice problem mastery, and recent code submissions.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/practice"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white shadow-glow transition-all"
            >
              <Terminal className="w-4 h-4" /> Practice Now
            </Link>
            <Link
              to="/problems"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#111320] border border-slate-700 hover:border-cyan-500/50 text-slate-200 transition-all"
            >
              <Code2 className="w-4 h-4 text-cyan-400" /> Question Bank
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Current Rating"
          value={stats?.rating ?? 1000}
          subtitle={`Peak: ${stats?.highestRating ?? stats?.rating ?? 1000} • ${stats?.tier?.name || 'Intermediate'}`}
          icon={Trophy}
          accent="cyan"
        />
        <StatCard
          title="Total Battles"
          value={stats?.totalBattles ?? 0}
          subtitle={`${stats?.wins ?? 0}W / ${stats?.losses ?? 0}L / ${stats?.draws ?? 0}D`}
          icon={Swords}
          accent="violet"
        />
        <StatCard
          title="Win Rate"
          value={`${stats?.winRate ?? 0}%`}
          subtitle={stats?.totalBattles > 0 ? 'Across ranked battles' : 'No battles played yet'}
          icon={Target}
          accent="emerald"
        />
        <StatCard
          title="Avg Coding Score"
          value={stats?.averageCodingScore !== null ? `${stats.averageCodingScore}%` : '—'}
          subtitle={`Accuracy: ${analytics?.summary?.accuracy ?? 0}% (${analytics?.summary?.totalSolved ?? 0}/${analytics?.summary?.totalAttempted ?? 0} solved)`}
          icon={Activity}
          accent="amber"
        />
      </div>

      {/* Phase 3 Analytics & Performance Charts (Real DB Records) */}
      {analytics && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Coding Performance & Rating Progression */}
          <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">Coding Performance Trend</h2>
              <span className="text-xs font-mono text-cyan-400">
                Avg Interview: {analytics.summary?.averageInterviewScore !== null ? `${analytics.summary.averageInterviewScore}/40` : '—'}
              </span>
            </div>
            {analytics.charts?.codingTrend?.length > 0 ? (
              <div className="flex items-end gap-2 h-32 pt-4">
                {analytics.charts.codingTrend.map((pt, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1" title={`${pt.title}: ${pt.score}%`}>
                    <div className="w-full bg-slate-800/80 rounded-t-md h-24 flex items-end overflow-hidden">
                      <div
                        className="w-full bg-gradient-to-t from-violet-600 to-cyan-400 rounded-t-md transition-all"
                        style={{ height: `${Math.max(6, pt.score)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">{pt.label}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-8 text-center">Submit practice solutions to populate your coding trend.</p>
            )}

            {/* Rating Progression */}
            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Rating Progression:</span>
              <div className="flex items-center gap-2 overflow-x-auto">
                {(analytics.charts?.ratingProgression || []).map((rp, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded bg-[#0b0d16] border border-slate-800 text-cyan-300">
                    {rp.label}: {rp.rating}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Topic Strengths, Difficulty & Win/Loss Distribution */}
          <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-white">Topic Strengths & Win/Loss</h2>

            {/* Difficulty & Win/Loss Pills */}
            <div className="grid grid-cols-3 gap-2 text-xs font-mono">
              {(analytics.difficultyPerformance || []).map((d) => (
                <div key={d.difficulty} className="p-2.5 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">{d.difficulty}</div>
                  <div className="text-white font-bold mt-0.5">{d.solved}/{d.attempted} solved</div>
                </div>
              ))}
            </div>

            {/* Topic Bars */}
            {analytics.topicPerformance?.length > 0 ? (
              <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                {analytics.topicPerformance.map((tp) => {
                  const pct = tp.attempted > 0 ? Math.round((tp.solved / tp.attempted) * 100) : 0;
                  return (
                    <div key={tp.topic} className="space-y-1 text-xs">
                      <div className="flex justify-between text-slate-300">
                        <span>{tp.topic}</span>
                        <span className="font-mono text-cyan-400">{tp.solved}/{tp.attempted} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-violet-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No topic attempts recorded yet.</p>
            )}

            {/* Win/Loss/Draw & Interview Trend */}
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="text-emerald-400">Wins: {analytics.summary?.winLossDistribution?.wins ?? 0}</span>
              <span className="text-rose-400">Losses: {analytics.summary?.winLossDistribution?.losses ?? 0}</span>
              <span className="text-slate-400">Draws: {analytics.summary?.winLossDistribution?.draws ?? 0}</span>
              <span className="text-violet-300">
                Interviews: {analytics.charts?.interviewTrend?.length ?? 0}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Quick Access Cards + Recent Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Quick Access */}
        <div className="lg:col-span-4 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Quick Access</h2>

          {/* 1v1 Battle Card (Live in Phase 2) */}
          <Link
            to="/battle"
            className="block rounded-2xl bg-gradient-to-br from-violet-600/15 to-purple-600/10 border border-violet-500/35 hover:border-violet-400 p-5 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-violet-500/20 text-violet-300">
                  <Swords className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-white group-hover:text-violet-300 transition-colors">
                  1v1 Battle Arena
                </h3>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Live
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Match against a random opponent or create a private invite room with synchronized server timers.
            </p>
          </Link>

          <Link
            to="/practice"
            className="block rounded-2xl bg-[#131522] border border-slate-800/80 hover:border-cyan-500/40 p-5 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-cyan-500/15 text-cyan-400">
                  <Terminal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-white group-hover:text-cyan-300 transition-colors">
                    Practice Mode
                  </h3>
                  <p className="text-xs text-slate-400">Monaco Editor & instant test runner</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition-colors" />
            </div>
          </Link>

          <Link
            to="/problems"
            className="block rounded-2xl bg-[#131522] border border-slate-800/80 hover:border-violet-500/40 p-5 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-500/15 text-purple-400">
                  <Code2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-white group-hover:text-violet-300 transition-colors">
                    Question Bank
                  </h3>
                  <p className="text-xs text-slate-400">Browse 32+ DSA problems by topic</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-violet-400 transition-colors" />
            </div>
          </Link>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Recent Activity</h2>
            <Link to="/problems" className="text-xs text-cyan-400 hover:text-cyan-300">
              Solve more problems →
            </Link>
          </div>

          {recentActivity.length === 0 ? (
            <EmptyState
              title="No practice submissions yet"
              description="Open any problem in Practice Mode and submit your solution to see your real-time activity here."
              action={
                <Link
                  to="/problems"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-violet-600 hover:bg-violet-500 text-white"
                >
                  Browse Question Bank
                </Link>
              }
            />
          ) : (
            <div className="rounded-2xl bg-[#131522] border border-slate-800/80 divide-y divide-slate-800/70 overflow-hidden">
              {recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <Link
                        to={`/practice/${item.problemSlug}`}
                        className="font-medium text-slate-100 hover:text-violet-400 transition-colors"
                      >
                        {item.problemTitle}
                      </Link>
                      <DifficultyBadge difficulty={item.difficulty} />
                      <StatusBadge status={item.status} />
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
                      <span>{item.language}</span>
                      <span>•</span>
                      <span>
                        {item.passedTestCases}/{item.totalTestCases} tests
                      </span>
                      <span>•</span>
                      <span>Score: {item.score}%</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatDate(item.submittedAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

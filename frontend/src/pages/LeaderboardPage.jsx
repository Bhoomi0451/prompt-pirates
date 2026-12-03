import { useEffect, useState } from 'react';
import { Trophy, Medal } from 'lucide-react';
import { leaderboardService } from '../services/leaderboardService';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../utils/formatters';
import TierBadge from '../components/TierBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [period, setPeriod] = useState('global');
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    leaderboardService
      .getLeaderboard(period, 50)
      .then((data) => {
        if (active) setLeaders(data.leaderboard || []);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load leaderboard'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white flex items-center gap-3">
            <Trophy className="w-7 h-7 text-amber-400" />
            ELO Leaderboard
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Competitive ELO rankings with peak ratings, tiers, and period performance.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[#131522] border border-slate-800 p-1">
          {['global', 'weekly', 'monthly'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                period === p ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>
      ) : loading ? (
        <LoadingSpinner label="Loading ELO rankings..." />
      ) : leaders.length === 0 ? (
        <EmptyState
          title={`No ${period} ranked battles yet`}
          description="Complete rated 1v1 battles to appear on this leaderboard."
        />
      ) : (
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 bg-[#0e101a] text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-5 w-20">Rank</th>
                  <th className="py-3.5 px-5">Commander</th>
                  <th className="py-3.5 px-5">Tier</th>
                  <th className="py-3.5 px-5">Current ELO</th>
                  <th className="py-3.5 px-5">Peak ELO</th>
                  {period !== 'global' && <th className="py-3.5 px-5">Period Δ</th>}
                  <th className="py-3.5 px-5">Wins</th>
                  <th className="py-3.5 px-5">Battles</th>
                  <th className="py-3.5 px-5 text-right">Win %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {leaders.map((entry) => {
                  const isMe = user && entry.id === user.id;
                  return (
                    <tr
                      key={entry.id}
                      className={`transition-colors ${
                        isMe ? 'bg-violet-500/10' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <td className="py-4 px-5 font-mono font-bold">
                        {entry.rank <= 3 ? (
                          <span
                            className={`inline-flex items-center gap-1 ${
                              entry.rank === 1
                                ? 'text-amber-400'
                                : entry.rank === 2
                                ? 'text-slate-300'
                                : 'text-amber-600'
                            }`}
                          >
                            <Medal className="w-4 h-4" /> #{entry.rank}
                          </span>
                        ) : (
                          <span className="text-slate-400">#{entry.rank}</span>
                        )}
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                            {entry.profileImage ? (
                              <img src={entry.profileImage} alt={entry.username} className="w-full h-full object-cover" />
                            ) : (
                              entry.username?.slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div>
                            <span className="font-medium text-white">{entry.username}</span>
                            {isMe && (
                              <span className="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/30">
                                YOU
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <TierBadge rating={entry.rating} />
                      </td>
                      <td className="py-4 px-5 font-mono font-semibold text-cyan-400">{entry.rating}</td>
                      <td className="py-4 px-5 font-mono text-slate-300">{entry.highestRating ?? entry.rating}</td>
                      {period !== 'global' && (
                        <td
                          className={`py-4 px-5 font-mono font-semibold ${
                            (entry.periodDelta || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {(entry.periodDelta || 0) >= 0 ? `+${entry.periodDelta || 0}` : entry.periodDelta}
                        </td>
                      )}
                      <td className="py-4 px-5 font-mono text-emerald-400">{entry.wins}</td>
                      <td className="py-4 px-5 font-mono text-slate-300">{entry.totalBattles}</td>
                      <td className="py-4 px-5 font-mono text-right text-slate-200">{entry.winPercentage}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

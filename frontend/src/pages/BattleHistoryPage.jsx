import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Filter, ArrowUpRight, Trophy } from 'lucide-react';
import { battleService } from '../services/battleService';
import { extractErrorMessage, formatDate } from '../utils/formatters';
import DifficultyBadge from '../components/DifficultyBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const RESULT_BADGES = {
  win: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  loss: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  draw: 'bg-slate-700/40 text-slate-300 border-slate-600/40',
  forfeit: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export default function BattleHistoryPage() {
  const [battles, setBattles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    result: 'all',
    difficulty: '',
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = {};
    if (filters.result !== 'all') params.result = filters.result;
    if (filters.difficulty) params.difficulty = filters.difficulty;
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;

    battleService
      .getBattleHistory(params)
      .then((res) => {
        if (active) setBattles(res.battles || []);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load battle history'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white flex items-center gap-3">
            <History className="w-7 h-7 text-violet-400" />
            Battle History
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Revisit completed 1v1 battles, coding scores, AI interview feedback, and final scorecards.
          </p>
        </div>
        <Link
          to="/battle"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-glow"
        >
          <Trophy className="w-4 h-4" /> New 1v1 Battle
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <select
          value={filters.result}
          onChange={(e) => setFilters({ ...filters, result: e.target.value })}
          className="px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-slate-200"
        >
          <option value="all">All Battles</option>
          <option value="wins">Wins</option>
          <option value="losses">Losses</option>
          <option value="draws">Draws</option>
          <option value="forfeits">Forfeits</option>
        </select>

        <select
          value={filters.difficulty}
          onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}
          className="px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-slate-200"
        >
          <option value="">All Difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>

        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          className="px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-slate-200"
        />

        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          className="px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-slate-200"
        />

        <button
          type="button"
          onClick={() => setFilters({ result: 'all', difficulty: '', startDate: '', endDate: '' })}
          className="px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 hover:border-slate-700 text-xs text-slate-400 hover:text-white inline-flex items-center justify-center gap-1.5"
        >
          <Filter className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {error ? (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>
      ) : loading ? (
        <LoadingSpinner label="Loading battle history..." />
      ) : battles.length === 0 ? (
        <EmptyState
          title="No battles match these filters"
          description="Compete in a 1v1 coding battle or clear your active filters to view past matches."
        />
      ) : (
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 bg-[#0e101a] text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">Battle ID</th>
                  <th className="py-3.5 px-4">Opponent</th>
                  <th className="py-3.5 px-4">Problem</th>
                  <th className="py-3.5 px-4">Difficulty</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Coding</th>
                  <th className="py-3.5 px-4">Interview</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Result</th>
                  <th className="py-3.5 px-4 text-right">Scorecard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {battles.map((b) => (
                  <tr key={b._id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4 font-mono text-slate-400">
                      {b._id.slice(-8)}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-white">
                      {b.opponent?.username || 'Opponent'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-200">{b.problem?.title || 'DSA Challenge'}</td>
                    <td className="py-3.5 px-4">
                      {b.problem?.difficulty && <DifficultyBadge difficulty={b.problem.difficulty} />}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">{formatDate(b.endedAt)}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-200">
                      {b.codingScore !== null ? `${b.codingScore}/60` : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-violet-300">
                      {b.interviewScore !== null ? `${b.interviewScore}/40` : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">
                      {b.totalScore !== null ? `${b.totalScore}/100` : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-mono border capitalize ${
                          RESULT_BADGES[b.outcome] || RESULT_BADGES.draw
                        }`}
                      >
                        {b.outcome}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/battle/${b._id}/scorecard`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 font-medium"
                      >
                        Scorecard <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

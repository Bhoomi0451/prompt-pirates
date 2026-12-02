import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, CheckCircle2, Terminal, Filter, ArrowUpRight } from 'lucide-react';
import { problemService } from '../services/problemService';
import { TOPICS, extractErrorMessage } from '../utils/formatters';
import DifficultyBadge from '../components/DifficultyBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function QuestionBankPage() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [topic, setTopic] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (difficulty) params.difficulty = difficulty;
        if (topic) params.topic = topic;

        const data = await problemService.getProblems(params);
        if (active) setProblems(data.problems || []);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to fetch problems'));
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, difficulty, topic]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">DSA Question Bank</h1>
          <p className="text-sm text-slate-400 mt-1">
            Filter by topic or difficulty, inspect constraints, and launch into Practice Mode.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-400">
          Showing <span className="text-cyan-400 font-semibold">{problems.length}</span> problems
        </div>
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by question title or tag..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white placeholder-slate-500"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-slate-200"
          >
            <option value="">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-slate-200"
          >
            <option value="">All Topics (13)</option>
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-1 flex">
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setDifficulty('');
              setTopic('');
            }}
            title="Reset filters"
            className="w-full px-3 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 hover:border-slate-700 text-xs text-slate-400 hover:text-white flex items-center justify-center gap-1"
          >
            <Filter className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Content */}
      {error ? (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>
      ) : loading ? (
        <LoadingSpinner label="Loading DSA problems..." />
      ) : problems.length === 0 ? (
        <EmptyState
          title="No matching problems"
          description="Try clearing your search query or selecting a different topic or difficulty."
        />
      ) : (
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 bg-[#0e101a] text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-5 w-12">Status</th>
                  <th className="py-3.5 px-5">Problem</th>
                  <th className="py-3.5 px-5">Topic</th>
                  <th className="py-3.5 px-5">Difficulty</th>
                  <th className="py-3.5 px-5">Acceptance</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {problems.map((p) => (
                  <tr key={p._id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-5">
                      {p.isSolved ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" title="Solved" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-slate-700 inline-block ml-1" />
                      )}
                    </td>
                    <td className="py-4 px-5">
                      <Link
                        to={`/problems/${p.slug}`}
                        className="font-medium text-slate-100 hover:text-violet-400 transition-colors inline-flex items-center gap-1"
                      >
                        {p.title}
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                      </Link>
                    </td>
                    <td className="py-4 px-5">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300 text-xs">
                        {p.topic}
                      </span>
                    </td>
                    <td className="py-4 px-5">
                      <DifficultyBadge difficulty={p.difficulty} />
                    </td>
                    <td className="py-4 px-5 font-mono text-xs text-slate-300">
                      {p.acceptanceRate !== null && p.acceptanceRate !== undefined
                        ? `${p.acceptanceRate}%`
                        : '—'}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <Link
                        to={`/practice/${p.slug}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 text-xs font-medium transition-colors"
                      >
                        <Terminal className="w-3.5 h-3.5" /> Solve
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

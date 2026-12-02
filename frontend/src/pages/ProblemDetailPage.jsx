import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Terminal, Clock, Cpu, CheckCircle2 } from 'lucide-react';
import { problemService } from '../services/problemService';
import { extractErrorMessage } from '../utils/formatters';
import DifficultyBadge from '../components/DifficultyBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ProblemDetailPage() {
  const { id } = useParams();
  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadProblem() {
      try {
        const data = await problemService.getProblemById(id);
        if (active) setProblem(data.problem);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load problem details'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProblem();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading problem specification..." />;

  if (error || !problem) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-4">
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error || 'Problem not found'}
        </div>
        <Link to="/problems" className="inline-flex items-center gap-1.5 text-sm text-violet-400">
          <ArrowLeft className="w-4 h-4" /> Back to Question Bank
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/problems" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to Question Bank
      </Link>

      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">{problem.title}</h1>
              <DifficultyBadge difficulty={problem.difficulty} />
              {problem.isSolved && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4" /> Solved
                </span>
              )}
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-400 font-mono flex-wrap">
              <span>Topic: {problem.topic}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-cyan-400" /> Time Limit: {problem.timeLimit} ms
              </span>
              <span className="inline-flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-violet-400" /> Memory: {problem.memoryLimit} MB
              </span>
            </div>
          </div>

          <Link
            to={`/practice/${problem.slug}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white shadow-glow transition-all shrink-0"
          >
            <Terminal className="w-4 h-4" /> Open in Practice Mode
          </Link>
        </div>

        {/* Description */}
        <div className="prose prose-invert max-w-none">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-2">Problem Description</h2>
          <p className="text-slate-200 whitespace-pre-line leading-relaxed text-sm sm:text-base">
            {problem.description}
          </p>
        </div>

        {/* Examples */}
        {problem.examples?.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Examples</h2>
            <div className="grid gap-4">
              {problem.examples.map((ex, i) => (
                <div key={i} className="rounded-xl bg-[#0b0d16] border border-slate-800/80 p-4 font-mono text-xs sm:text-sm space-y-1.5">
                  <div>
                    <span className="text-slate-400">Input: </span>
                    <span className="text-cyan-300">{ex.input}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Output: </span>
                    <span className="text-emerald-300">{ex.output}</span>
                  </div>
                  {ex.explanation && (
                    <div className="text-slate-400 font-sans text-xs pt-1">
                      <strong className="text-slate-300">Explanation:</strong> {ex.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Constraints */}
        {problem.constraints?.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Constraints</h2>
            <ul className="list-disc list-inside space-y-1 text-sm font-mono text-slate-300">
              {problem.constraints.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Sample Test Cases */}
        {problem.visibleTestCases?.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Sample Test Cases</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {problem.visibleTestCases.map((tc, idx) => (
                <div key={idx} className="rounded-xl bg-[#0b0d16] border border-slate-800/80 p-3.5 text-xs font-mono space-y-1">
                  <div className="text-slate-400">Case #{idx + 1}</div>
                  <div className="text-slate-200 truncate">Input: {tc.displayInput || tc.input}</div>
                  <div className="text-emerald-400 truncate">Expected: {tc.expectedOutput}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tags */}
        {problem.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {problem.tags.map((tag) => (
              <span key={tag} className="px-2.5 py-1 rounded-full text-xs bg-slate-800/80 text-slate-300">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

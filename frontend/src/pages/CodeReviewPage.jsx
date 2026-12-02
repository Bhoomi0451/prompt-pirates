import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Bug,
  Zap,
  ShieldAlert,
  GitCompare,
  Code2,
} from 'lucide-react';
import { codeReviewService } from '../services/codeReviewService';
import { practiceService } from '../services/practiceService';
import { extractErrorMessage, formatDate } from '../utils/formatters';
import DifficultyBadge from '../components/DifficultyBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function CodeReviewPage() {
  const { reviewId } = useParams();
  const navigate = useNavigate();

  const [reviews, setReviews] = useState([]);
  const [practiceHistory, setPracticeHistory] = useState([]);
  const [selectedReview, setSelectedReview] = useState(null);
  const [compareReview, setCompareReview] = useState(null);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [revRes, histRes] = await Promise.all([
        codeReviewService.getMyReviews(),
        practiceService.getHistory({ limit: 15 }),
      ]);
      const list = revRes.reviews || [];
      setReviews(list);
      setPracticeHistory(histRes.submissions || []);

      if (reviewId) {
        const match = list.find((r) => r._id === reviewId);
        if (match) setSelectedReview(match);
        else {
          const single = await codeReviewService.getReviewById(reviewId);
          setSelectedReview(single.review);
        }
      } else if (list.length > 0) {
        setSelectedReview(list[0]);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load AI Code Reviewer'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [reviewId]);

  const handleReviewSubmission = async (practiceSubmissionId) => {
    setGenerating(true);
    setError('');
    try {
      const res = await codeReviewService.createReview({ practiceSubmissionId });
      setReviews((prev) => [res.review, ...prev]);
      setSelectedReview(res.review);
      navigate(`/code-review/${res.review._id}`, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'AI Code Review failed'));
    } finally {
      setGenerating(false);
    }
  };

  const handleRerun = async (id) => {
    setGenerating(true);
    setError('');
    try {
      const res = await codeReviewService.rerunReview(id);
      setReviews((prev) => [res.review, ...prev]);
      setSelectedReview(res.review);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to re-run code review'));
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading AI Code Reviewer..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white flex items-center gap-3">
            <Sparkles className="w-7 h-7 text-violet-400" />
            AI Code Reviewer
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Deep correctness, Big-O complexity, edge-case, and optimization analysis grounded in your test results.
          </p>
        </div>
        <Link
          to="/practice"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#131522] border border-slate-700 hover:border-violet-500 text-xs font-semibold text-slate-200"
        >
          <Code2 className="w-4 h-4 text-cyan-400" /> Open Practice Editor
        </Link>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Saved Reviews & Recent Practice Submissions */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Review a Practice Submission
            </h2>
            {practiceHistory.length === 0 ? (
              <p className="text-xs text-slate-500">Submit code in Practice Mode to review it here.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {practiceHistory.map((sub) => (
                  <div
                    key={sub._id}
                    className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{sub.problemId?.title}</p>
                      <p className="text-[11px] font-mono text-slate-400">
                        {sub.language} • {sub.passedTestCases}/{sub.totalTestCases} tests
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={generating}
                      onClick={() => handleReviewSubmission(sub._id)}
                      className="px-2.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-[11px] font-semibold text-white shrink-0"
                    >
                      {generating ? '...' : 'Review'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Saved Review Reports ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-500">No code reviews generated yet.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {reviews.map((r) => (
                  <div
                    key={r._id}
                    onClick={() => setSelectedReview(r)}
                    className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                      selectedReview?._id === r._id
                        ? 'bg-violet-500/15 border-violet-500/40'
                        : 'bg-[#0b0d16] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white truncate">{r.problemId?.title}</span>
                      <span className="font-mono text-xs font-bold text-cyan-400">{r.overallScore}/100</span>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400 font-mono">
                      <span>{r.language}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCompareReview(compareReview?._id === r._id ? null : r);
                        }}
                        className="text-violet-400 hover:text-violet-300 inline-flex items-center gap-1"
                      >
                        <GitCompare className="w-3 h-3" />
                        {compareReview?._id === r._id ? 'Uncompare' : 'Compare'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Review Report */}
        <div className="lg:col-span-8 space-y-5">
          {!selectedReview ? (
            <EmptyState
              title="Select or generate a Code Review"
              description="Click Review on any practice submission or use 'Review My Code' directly from Practice Mode."
            />
          ) : (
            <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-display text-2xl font-bold text-white">
                      {selectedReview.problemId?.title}
                    </h2>
                    {selectedReview.problemId?.difficulty && (
                      <DifficultyBadge difficulty={selectedReview.problemId.difficulty} />
                    )}
                  </div>
                  <p className="text-xs font-mono text-slate-400 mt-1">
                    {selectedReview.language} • {selectedReview.algorithmIdentified} • {formatDate(selectedReview.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-mono text-3xl font-bold text-cyan-400">
                      {selectedReview.overallScore}/100
                    </div>
                    <div className="text-[11px] text-slate-400">Review Score</div>
                  </div>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => handleRerun(selectedReview._id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
                    Re-run
                  </button>
                </div>
              </div>

              {/* 6 Category Scores */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Correctness</div>
                  <div className="text-white font-bold mt-1">{selectedReview.categoryScores?.correctness}/30</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Algorithm</div>
                  <div className="text-white font-bold mt-1">{selectedReview.categoryScores?.algorithmSelection}/20</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Time Complexity</div>
                  <div className="text-white font-bold mt-1">{selectedReview.categoryScores?.timeComplexity}/15</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Space Complexity</div>
                  <div className="text-white font-bold mt-1">{selectedReview.categoryScores?.spaceComplexity}/10</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Code Quality</div>
                  <div className="text-white font-bold mt-1">{selectedReview.categoryScores?.codeQuality}/15</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Edge Cases</div>
                  <div className="text-white font-bold mt-1">{selectedReview.categoryScores?.edgeCaseHandling}/10</div>
                </div>
              </div>

              {/* Complexity & Overall Feedback */}
              <div className="rounded-xl bg-[#0b0d16] border border-slate-800 p-4 space-y-2 text-xs">
                <div className="text-cyan-300 font-mono">Time: {selectedReview.timeComplexity}</div>
                <div className="text-violet-300 font-mono">Space: {selectedReview.spaceComplexity}</div>
                <p className="text-slate-200 pt-1 leading-relaxed">{selectedReview.aiFeedback}</p>
              </div>

              {/* Strengths / Issues / Optimizations / Edge Cases */}
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-4 space-y-1.5">
                  <h3 className="font-semibold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Strengths
                  </h3>
                  <ul className="list-disc list-inside text-slate-300 space-y-1">
                    {(selectedReview.strengths || []).map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>

                <div className="rounded-xl bg-rose-500/5 border border-rose-500/20 p-4 space-y-1.5">
                  <h3 className="font-semibold text-rose-300 flex items-center gap-1.5">
                    <Bug className="w-4 h-4" /> Detected Issues & Weaknesses
                  </h3>
                  <ul className="list-disc list-inside text-slate-300 space-y-1">
                    {[...(selectedReview.detectedIssues || []), ...(selectedReview.weaknesses || [])].map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-cyan-500/5 border border-cyan-500/20 p-4 space-y-1.5">
                  <h3 className="font-semibold text-cyan-300 flex items-center gap-1.5">
                    <Zap className="w-4 h-4" /> Optimization Recommendations
                  </h3>
                  <ul className="list-disc list-inside text-slate-300 space-y-1">
                    {(selectedReview.optimizations || []).map((o, i) => <li key={i}>{o}</li>)}
                  </ul>
                </div>

                <div className="rounded-xl bg-amber-500/5 border border-amber-500/20 p-4 space-y-1.5">
                  <h3 className="font-semibold text-amber-300 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" /> Edge Cases to Test
                  </h3>
                  <ul className="list-disc list-inside text-slate-300 space-y-1">
                    {(selectedReview.edgeCases || []).map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </div>
              </div>

              {/* Submitted Code (read-only, never overwritten) */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Reviewed Source Code
                </h3>
                <pre className="p-4 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto max-h-60">
                  <code>{selectedReview.sourceCode}</code>
                </pre>
              </div>

              {/* Comparison Panel */}
              {compareReview && compareReview._id !== selectedReview._id && (
                <div className="rounded-xl bg-violet-500/10 border border-violet-500/30 p-4 space-y-2 text-xs">
                  <h3 className="font-semibold text-violet-200 flex items-center gap-1.5">
                    <GitCompare className="w-4 h-4" /> Comparison with {compareReview.problemId?.title} ({formatDate(compareReview.createdAt)})
                  </h3>
                  <div className="grid grid-cols-3 gap-2 font-mono">
                    <div>Selected: <strong className="text-cyan-300">{selectedReview.overallScore}/100</strong></div>
                    <div>Compared: <strong className="text-violet-300">{compareReview.overallScore}/100</strong></div>
                    <div>
                      Delta:{' '}
                      <strong className={selectedReview.overallScore >= compareReview.overallScore ? 'text-emerald-400' : 'text-rose-400'}>
                        {selectedReview.overallScore - compareReview.overallScore >= 0 ? '+' : ''}
                        {selectedReview.overallScore - compareReview.overallScore}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

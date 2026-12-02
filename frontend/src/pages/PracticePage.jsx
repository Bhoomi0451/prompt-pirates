import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Cpu,
  History,
  FileText,
  ChevronDown,
} from 'lucide-react';
import { problemService } from '../services/problemService';
import { practiceService } from '../services/practiceService';
import { codeReviewService } from '../services/codeReviewService';
import {
  LANGUAGE_LABELS,
  MONACO_LANGUAGE_MAP,
  formatDate,
  extractErrorMessage,
} from '../utils/formatters';
import DifficultyBadge from '../components/DifficultyBadge';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function PracticePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [problemsList, setProblemsList] = useState([]);
  const [problem, setProblem] = useState(null);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [activeTab, setActiveTab] = useState('description'); // 'description' | 'history'
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [evalResult, setEvalResult] = useState(null);
  const [error, setError] = useState('');

  // Load problem list for quick switcher
  useEffect(() => {
    let active = true;
    problemService
      .getProblems({ limit: 50 })
      .then((data) => {
        if (!active) return;
        const list = data.problems || [];
        setProblemsList(list);
        if (!id && list.length > 0) {
          navigate(`/practice/${list[0].slug}`, { replace: true });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const loadHistory = useCallback(async (problemId) => {
    try {
      const data = await practiceService.getHistory({ problemId, limit: 20 });
      setHistory(data.submissions || []);
    } catch {
      // Ignore history load errors
    }
  }, []);

  // Load selected problem details
  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError('');
    setEvalResult(null);

    problemService
      .getProblemById(id)
      .then((data) => {
        if (!active) return;
        const p = data.problem;
        setProblem(p);
        setCode(p.starterCode?.[language] || '');
        loadHistory(p._id);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load problem'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, loadHistory]);

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (problem?.starterCode?.[newLang]) {
      setCode(problem.starterCode[newLang]);
    }
    setEvalResult(null);
  };

  const handleResetCode = () => {
    if (problem?.starterCode?.[language]) {
      setCode(problem.starterCode[language]);
    }
    setEvalResult(null);
  };

  const handleRun = async () => {
    if (!problem) return;
    setRunning(true);
    setError('');
    try {
      const data = await practiceService.runCode({
        problemId: problem._id,
        language,
        sourceCode: code,
      });
      setEvalResult({ ...data.result, mode: 'run' });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to run code'));
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!problem) return;
    setSubmitting(true);
    setError('');
    try {
      const data = await practiceService.submitCode({
        problemId: problem._id,
        language,
        sourceCode: code,
      });
      const sub = data.submission;
      setEvalResult({
        status: sub.status,
        testCaseResults: sub.testCaseResults,
        passedTestCases: sub.passedTestCases,
        totalTestCases: sub.totalTestCases,
        executionTime: sub.executionTime,
        memoryUsed: sub.memoryUsed,
        score: sub.score,
        submissionId: sub._id,
        mode: 'submit',
      });
      loadHistory(problem._id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Submission failed'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !problem) {
    return <LoadingSpinner label="Preparing Practice Arena..." />;
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-4 space-y-3">
      {/* Top Toolbar */}
      <div className="rounded-xl bg-[#131522] border border-slate-800/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <select
              value={problem?.slug || ''}
              onChange={(e) => navigate(`/practice/${e.target.value}`)}
              className="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-[#0b0d16] border border-slate-700 text-sm font-medium text-white focus:border-violet-500 focus:outline-none"
            >
              {problemsList.map((p) => (
                <option key={p._id} value={p.slug}>
                  {p.title} ({p.difficulty})
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
          {problem && <DifficultyBadge difficulty={problem.difficulty} />}
          {problem && (
            <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300">
              {problem.topic}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#0b0d16] border border-slate-700 text-xs font-mono text-cyan-300 focus:border-violet-500 focus:outline-none"
          >
            {Object.entries(LANGUAGE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleResetCode}
            title="Reset to starter code"
            className="p-2 rounded-lg bg-[#0b0d16] border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={running || submitting}
            onClick={handleRun}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-sm font-medium text-slate-100 transition-colors"
          >
            <Play className="w-3.5 h-3.5 text-cyan-400" />
            {running ? 'Running...' : 'Run'}
          </button>

          <button
            type="button"
            disabled={running || submitting}
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-60 text-sm font-semibold text-white shadow-glow transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            {submitting ? 'Evaluating...' : 'Submit'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid lg:grid-cols-12 gap-4 min-h-[calc(100vh-11rem)]">
        {/* Left Panel: Problem & History */}
        <div className="lg:col-span-5 rounded-2xl bg-[#131522] border border-slate-800/80 flex flex-col overflow-hidden max-h-[calc(100vh-10rem)]">
          <div className="flex border-b border-slate-800/80 bg-[#0e101a] px-3 pt-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('description')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                activeTab === 'description'
                  ? 'border-violet-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Description
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                activeTab === 'history'
                  ? 'border-violet-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Submissions ({history.length})
            </button>
          </div>

          <div className="p-5 overflow-y-auto flex-1 space-y-5">
            {activeTab === 'description' && problem ? (
              <>
                <div>
                  <h1 className="font-display text-xl font-bold text-white">{problem.title}</h1>
                  <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed mt-3">
                    {problem.description}
                  </p>
                </div>

                {problem.examples?.length > 0 && (
                  <div className="space-y-2.5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Examples</h2>
                    {problem.examples.map((ex, i) => (
                      <div
                        key={i}
                        className="rounded-xl bg-[#0b0d16] border border-slate-800/80 p-3.5 font-mono text-xs space-y-1"
                      >
                        <div>
                          <span className="text-slate-400">Input: </span>
                          <span className="text-cyan-300">{ex.input}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Output: </span>
                          <span className="text-emerald-300">{ex.output}</span>
                        </div>
                        {ex.explanation && (
                          <div className="text-slate-400 font-sans pt-1">{ex.explanation}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {problem.constraints?.length > 0 && (
                  <div className="space-y-1.5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Constraints</h2>
                    <ul className="list-disc list-inside space-y-1 text-xs font-mono text-slate-300">
                      {problem.constraints.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                {history.length === 0 ? (
                  <p className="text-sm text-slate-400 py-8 text-center">
                    No submissions yet for this problem.
                  </p>
                ) : (
                  history.map((sub) => (
                    <div
                      key={sub._id}
                      className="rounded-xl bg-[#0b0d16] border border-slate-800/80 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <StatusBadge status={sub.status} />
                        <span className="text-[11px] font-mono text-slate-400">
                          {formatDate(sub.submittedAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                        <span>{sub.language}</span>
                        <span>•</span>
                        <span>
                          {sub.passedTestCases}/{sub.totalTestCases} passed
                        </span>
                        <span>•</span>
                        <span>{sub.executionTime} ms</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Monaco Editor + Test Results */}
        <div className="lg:col-span-7 flex flex-col gap-4 max-h-[calc(100vh-10rem)]">
          <div className="flex-1 min-h-[340px] rounded-2xl overflow-hidden border border-slate-800/80 bg-[#1e1e1e]">
            <Editor
              height="100%"
              language={MONACO_LANGUAGE_MAP[language] || 'javascript'}
              theme="vs-dark"
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: 'JetBrains Mono, monospace',
                scrollBeyondLastLine: false,
                automaticLayout: true,
                padding: { top: 14 },
              }}
            />
          </div>

          {/* Test Case Results Panel */}
          <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4 max-h-[260px] overflow-y-auto">
            {!evalResult ? (
              <div className="text-xs text-slate-400 flex items-center justify-between">
                <span>Click <strong>Run</strong> to test visible cases or <strong>Submit</strong> to evaluate & save.</span>
                <span className="font-mono text-slate-500">JavaScript executes natively in Node.js</span>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <StatusBadge status={evalResult.status} />
                    <span className="text-xs font-mono text-slate-300">
                      {evalResult.passedTestCases}/{evalResult.totalTestCases} Test Cases Passed
                    </span>
                    {evalResult.mode === 'submit' && (
                      <>
                        <span className="text-xs font-mono text-violet-300">
                          (Saved • Score {evalResult.score}%)
                        </span>
                        {evalResult.submissionId && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const rev = await codeReviewService.createReview({
                                  practiceSubmissionId: evalResult.submissionId,
                                });
                                navigate(`/code-review/${rev.review._id}`);
                              } catch (err) {
                                setError(extractErrorMessage(err, 'Unable to start AI code review'));
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-semibold"
                          >
                            Review My Code
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-cyan-400" /> {evalResult.executionTime} ms
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Cpu className="w-3.5 h-3.5 text-violet-400" /> {evalResult.memoryUsed} MB
                    </span>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  {evalResult.testCaseResults.map((tc) => (
                    <div
                      key={tc.testCaseIndex}
                      className={`rounded-xl p-3 border text-xs font-mono space-y-1 ${
                        tc.passed
                          ? 'bg-emerald-500/5 border-emerald-500/25'
                          : 'bg-rose-500/5 border-rose-500/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                          {tc.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-400" />
                          )}
                          Case #{tc.testCaseIndex + 1} {tc.isHidden ? '(Hidden)' : ''}
                        </span>
                        <span className="text-slate-500">{tc.executionTime} ms</span>
                      </div>
                      {!tc.isHidden && (
                        <>
                          <div className="text-slate-400 truncate">In: {tc.input}</div>
                          <div className="text-emerald-300 truncate">Expected: {tc.expectedOutput}</div>
                          {tc.actualOutput && (
                            <div className="text-slate-200 truncate">Actual: {tc.actualOutput}</div>
                          )}
                        </>
                      )}
                      {tc.error && <div className="text-rose-300 break-words">Error: {tc.error}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Cpu,
  Mic,
  MicOff,
  Send,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Code2,
} from 'lucide-react';
import { interviewService } from '../services/interviewService';
import { extractErrorMessage } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';

export default function BattleInterviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [interview, setInterview] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [aiUnavailable, setAiUnavailable] = useState(false);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [inputMode, setInputMode] = useState('typed');
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const [questionSecondsLeft, setQuestionSecondsLeft] = useState(120);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const initInterview = async () => {
    setLoading(true);
    setError('');
    setAiUnavailable(false);
    try {
      const data = await interviewService.startInterview(id);
      setInterview(data.interview);
      setAnalysis(data.analysis);

      if (data.interview?.status === 'completed') {
        navigate(`/battle/${id}/scorecard`, { replace: true });
        return;
      }

      const answeredIds = new Set((data.interview?.submittedAnswers || []).map((a) => a.questionId));
      const firstUnanswered = (data.interview?.generatedQuestions || []).findIndex(
        (q) => !answeredIds.has(q.questionId)
      );
      setCurrentIdx(firstUnanswered !== -1 ? firstUnanswered : 0);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to initialize AI interview');
      setError(msg);
      if (err?.response?.status === 503) {
        setAiUnavailable(true);
        // Load any existing interview/analysis shell
        try {
          const existing = await interviewService.getInterview(id);
          setInterview(existing.interview);
          setAnalysis(existing.analysis);
        } catch {
          // Ignore
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initInterview();
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [id]);

  const questions = interview?.generatedQuestions || [];
  const currentQ = questions[currentIdx];

  // Reset per-question timer when question changes
  useEffect(() => {
    if (!currentQ) return;
    setQuestionSecondsLeft(currentQ.timeLimitSeconds || 120);
    const timer = setInterval(() => {
      setQuestionSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [currentQ?.questionId]);

  const toggleVoice = () => {
    if (!speechSupported) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript + ' ';
      }
      setAnswerText((prev) => `${prev}${prev ? ' ' : ''}${transcript.trim()}`);
      setInputMode('voice');
    };

    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const handleSubmitAnswer = async () => {
    if (!currentQ || !answerText.trim()) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
    setSubmitting(true);
    setError('');
    setAiUnavailable(false);

    const spent = Math.max(0, (currentQ.timeLimitSeconds || 120) - questionSecondsLeft);
    try {
      const res = await interviewService.submitAnswer(id, {
        questionId: currentQ.questionId,
        answerText: answerText.trim(),
        inputMode,
        timeSpentSeconds: spent,
      });
      setInterview(res.interview);
      setAnswerText('');
      setInputMode('typed');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to submit answer'));
      if (err?.response?.status === 503) {
        setAiUnavailable(true);
        const refreshed = await interviewService.getInterview(id).catch(() => null);
        if (refreshed?.interview) setInterview(refreshed.interview);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetryEvaluation = async () => {
    setRetrying(true);
    setError('');
    setAiUnavailable(false);
    try {
      const res = await interviewService.retryEvaluation(id);
      setInterview(res.interview);
    } catch (err) {
      setError(extractErrorMessage(err, 'AI evaluation retry failed'));
      if (err?.response?.status === 503) setAiUnavailable(true);
    } finally {
      setRetrying(false);
    }
  };

  const handleCompleteInterview = async () => {
    setCompleting(true);
    setError('');
    try {
      await interviewService.completeInterview(id);
      navigate(`/battle/${id}/scorecard`, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to finalize interview'));
    } finally {
      setCompleting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Analyzing your code & preparing personalized interview..." />;

  const submittedMap = new Map((interview?.submittedAnswers || []).map((a) => [a.questionId, a]));
  const evalMap = new Map((interview?.individualEvaluations || []).map((e) => [e.questionId, e]));
  const currentAnswer = currentQ ? submittedMap.get(currentQ.questionId) : null;
  const currentEval = currentQ ? evalMap.get(currentQ.questionId) : null;
  const remainingCount = Math.max(0, questions.length - (interview?.submittedAnswers?.length || 0));
  const allAnswered = questions.length > 0 && remainingCount === 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-wider">
            <Cpu className="w-4 h-4" /> AI Technical Interview
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Code Defense & Concept Evaluation
          </h1>
        </div>
        <Link
          to={`/battle/${id}/scorecard`}
          className="text-xs font-mono text-slate-400 hover:text-white underline"
        >
          View Scorecard Status →
        </Link>
      </div>

      {/* Code Analysis Summary Card */}
      {analysis && (
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Code2 className="w-4 h-4 text-violet-400" />
              Pre-Interview Code Analysis ({analysis.source === 'static+ai' ? 'Static + AI' : 'Static Analysis'})
            </h2>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30">
                {analysis.algorithm}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                Time: {analysis.estimatedTimeComplexity}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                Space: {analysis.estimatedSpaceComplexity}
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-300">{analysis.implementationExplanation}</p>
          {analysis.complexityNote && (
            <p className="text-[11px] text-slate-400 italic">{analysis.complexityNote}</p>
          )}
        </div>
      )}

      {/* Error / AI Unavailable State */}
      {error && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-5 space-y-3">
          <div className="flex items-start gap-2.5 text-rose-200 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">AI Service Notice</p>
              <p className="text-xs mt-1 text-rose-200/90">{error}</p>
            </div>
          </div>
          {aiUnavailable && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {questions.length === 0 ? (
                <button
                  type="button"
                  onClick={initInterview}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Retry AI Question Generation
                </button>
              ) : (
                <button
                  type="button"
                  disabled={retrying}
                  onClick={handleRetryEvaluation}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {retrying ? 'Retrying...' : 'Retry AI Evaluation (Answers Preserved)'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Interview Workspace */}
      {questions.length > 0 && currentQ && (
        <div className="rounded-2xl bg-[#131522] border border-violet-500/25 p-6 space-y-6">
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span>
                Question {currentIdx + 1} of {questions.length} • Remaining: {remainingCount}
              </span>
              <span className="inline-flex items-center gap-1.5 text-cyan-400">
                <Clock className="w-3.5 h-3.5" />
                {Math.floor(questionSecondsLeft / 60)}:{String(questionSecondsLeft % 60).padStart(2, '0')}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all"
                style={{ width: `${((interview?.submittedAnswers?.length || 0) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Question Display */}
          <div className="space-y-3">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-mono bg-violet-500/15 text-violet-300 border border-violet-500/30">
              {currentQ.category}
            </span>
            <h2 className="font-display text-xl font-bold text-white leading-snug">
              {currentQ.questionText}
            </h2>
          </div>

          {/* Answer Input or Submitted Feedback */}
          {currentAnswer ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0b0d16] border border-slate-800 p-4 space-y-1">
                <p className="text-xs font-mono text-slate-400">
                  Your Answer ({currentAnswer.inputMode}):
                </p>
                <p className="text-sm text-slate-200 whitespace-pre-line">{currentAnswer.answerText}</p>
              </div>

              {currentEval ? (
                <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/25 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      AI Evaluation ({currentEval.correctness.replace('_', ' ')})
                    </span>
                    <span className="font-mono text-sm font-bold text-white">
                      {currentEval.score}/10
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{currentEval.explanation}</p>
                  {currentEval.missingConcepts?.length > 0 && (
                    <p className="text-xs text-amber-300">
                      Missing concepts: {currentEval.missingConcepts.join(', ')}
                    </p>
                  )}
                  {currentEval.suggestedImprovement && (
                    <p className="text-xs text-cyan-300">
                      Tip: {currentEval.suggestedImprovement}
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                  Answer preserved in database. Use Retry AI Evaluation above to grade it.
                </div>
              )}

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-white"
                >
                  Previous
                </button>
                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => i + 1)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
                  >
                    Next Question <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={completing || !allAnswered}
                    onClick={handleCompleteInterview}
                    className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 disabled:opacity-50 text-xs font-semibold text-white shadow-glow"
                  >
                    {completing ? 'Finalizing...' : 'Complete Interview & View Scorecard'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <textarea
                rows={5}
                value={answerText}
                onChange={(e) => {
                  setAnswerText(e.target.value);
                  if (inputMode !== 'voice') setInputMode('typed');
                }}
                placeholder="Explain your reasoning clearly—reference your algorithm, data structures, time/space complexity, and edge cases..."
                className="w-full px-4 py-3 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white placeholder-slate-500"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {speechSupported ? (
                    <button
                      type="button"
                      onClick={toggleVoice}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                        listening
                          ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                          : 'bg-[#0b0d16] border-slate-700 text-slate-300 hover:border-cyan-500'
                      }`}
                    >
                      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-cyan-400" />}
                      {listening ? 'Stop Voice Input' : 'Voice Answer'}
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      Voice input unavailable in this browser; typed answers enabled.
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={submitting || !answerText.trim()}
                  onClick={handleSubmitAnswer}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-50 text-white text-sm shadow-glow"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Evaluating Answer...' : 'Submit Answer'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

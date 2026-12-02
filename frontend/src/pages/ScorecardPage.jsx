import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Trophy,
  ArrowLeft,
  Cpu,
  Code2,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { battleService } from '../services/battleService';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage, formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import DifficultyBadge from '../components/DifficultyBadge';
import StatusBadge from '../components/StatusBadge';

export default function ScorecardPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    battleService
      .getBattleScorecard(id)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load battle scorecard'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingSpinner label="Generating final scorecard..." />;

  if (error || !data?.battle) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error || 'Scorecard unavailable'}
        </div>
        <Link to="/history" className="text-sm text-violet-400">
          ← Back to Battle History
        </Link>
      </div>
    );
  }

  const { battle, battleResult, scorecards = [], myAnalysis, myInterview, mySubmission, violations = [] } = data;
  const participantsById = new Map(
    (battle.participants || []).map((p) => [(p.userId?._id || p.userId).toString(), p.userId])
  );

  const isPendingInterviews = battleResult?.resultType === 'pending_interviews';
  const winnerId = battleResult?.finalWinnerId?.toString();
  const winnerUser = winnerId ? participantsById.get(winnerId) : null;
  const iWon = winnerId && winnerId === user?.id;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/history" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="w-4 h-4" /> Battle History
        </Link>
        {myInterview?.status !== 'completed' && !isPendingInterviews === false && (
          <Link
            to={`/battle/${id}/interview`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-glow"
          >
            <Cpu className="w-4 h-4" /> Complete Your AI Interview
          </Link>
        )}
      </div>

      {/* Winner Announcement Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#16182b] via-[#1c1632] to-[#101c2c] border border-violet-500/35 p-6 sm:p-8 text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-mono">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          {isPendingInterviews ? 'Awaiting Both AI Interviews' : `Final Result (${battleResult?.resultType?.toUpperCase()})`}
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white flex items-center justify-center gap-3">
          <Trophy className={`w-8 h-8 ${iWon ? 'text-amber-400' : 'text-cyan-400'}`} />
          {isPendingInterviews
            ? 'Pending Final Confirmation'
            : battleResult?.resultType === 'draw'
            ? 'Match Drawn'
            : winnerUser
            ? `Winner: ${winnerUser.username}`
            : 'Battle Finalized'}
        </h1>
        <p className="text-sm text-slate-300 max-w-2xl mx-auto">{battleResult?.summary}</p>
      </div>

      {/* Battle Overview */}
      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div>
          <span className="text-slate-400 block">Battle ID</span>
          <span className="font-mono text-slate-200">{battle._id}</span>
        </div>
        <div>
          <span className="text-slate-400 block">Problem</span>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="font-semibold text-white">{battle.problemId?.title}</span>
            {battle.problemId?.difficulty && <DifficultyBadge difficulty={battle.problemId.difficulty} />}
          </div>
        </div>
        <div>
          <span className="text-slate-400 block">Battle Date</span>
          <span className="text-slate-200">{formatDate(battle.endedAt)}</span>
        </div>
        <div>
          <span className="text-slate-400 block">Configured Duration</span>
          <span className="font-mono text-cyan-400">{Math.round((battle.duration || 1800) / 60)} mins</span>
        </div>
      </div>

      {/* Side-by-Side Participant Scorecards */}
      <div className="grid md:grid-cols-2 gap-6">
        {(battleResult?.participantResults || []).map((pr) => {
          const uid = pr.userId?.toString();
          const u = participantsById.get(uid);
          const sc = scorecards.find((s) => (s.userId?._id || s.userId).toString() === uid);
          const isWinner = winnerId === uid;
          const userViolations = violations.filter((v) => v.userId?.toString() === uid);

          return (
            <div
              key={uid}
              className={`rounded-2xl bg-[#131522] border p-6 space-y-5 ${
                isWinner ? 'border-emerald-500/45 shadow-glow' : 'border-slate-800/80'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {u?.username || 'Participant'} {uid === user?.id ? '(You)' : ''}
                  </h2>
                  <p className="text-xs font-mono text-slate-400">
                    Rank #{sc?.rank || (isWinner ? 1 : 2)} • Interview: {pr.interviewStatus}
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-mono text-2xl font-bold text-cyan-400">{pr.totalScore}/100</div>
                  <div className="text-[11px] text-slate-400">Total Score</div>
                </div>
              </div>

              {/* 60 / 40 Breakdown */}
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Coding (60 pts)</div>
                  <div className="text-lg font-bold text-white mt-0.5">{pr.codingScore}/60</div>
                  <div className="text-[11px] text-slate-400 mt-1 space-y-0.5">
                    <div>Correctness: {pr.codingBreakdown?.correctness ?? 0}/35</div>
                    <div>Time Eff: {pr.codingBreakdown?.timeEfficiency ?? 0}/10</div>
                    <div>Space Eff: {pr.codingBreakdown?.spaceEfficiency ?? 0}/5</div>
                    <div>Quality: {pr.codingBreakdown?.codeQuality ?? 0}/10</div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">AI Interview (40 pts)</div>
                  <div className="text-lg font-bold text-violet-300 mt-0.5">{pr.interviewScore}/40</div>
                  <div className="text-[11px] text-slate-400 mt-1 space-y-0.5">
                    <div>Algo: {pr.interviewBreakdown?.algorithmUnderstanding ?? 0}/10</div>
                    <div>DS: {pr.interviewBreakdown?.dataStructureUnderstanding ?? 0}/8</div>
                    <div>Complexity: {pr.interviewBreakdown?.complexityUnderstanding ?? 0}/8</div>
                    <div>Edge/Clarity: {((pr.interviewBreakdown?.edgeCasesReasoning ?? 0) + (pr.interviewBreakdown?.explanationClarity ?? 0)).toFixed(1)}/14</div>
                  </div>
                </div>
              </div>

              {/* Execution Metrics */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono pt-2 border-t border-slate-800/80">
                <StatusBadge status={pr.submissionStatus} />
                <span className="text-slate-300">
                  Tests: {pr.passedTestCases}/{pr.totalTestCases}
                </span>
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {pr.executionTime} ms
                </span>
                <span className="text-slate-400">{pr.memoryUsed} MB</span>
              </div>

              {userViolations.length > 0 && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-200 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{userViolations.length} anti-cheat violation(s) recorded</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Your Code Analysis, Submitted Code & Interview Feedback */}
      {(myAnalysis || mySubmission || myInterview) && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            {myAnalysis && (
              <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-cyan-400" /> Your Code Analysis
                </h3>
                <div className="text-xs space-y-1.5 text-slate-300">
                  <div><strong>Algorithm:</strong> {myAnalysis.algorithm}</div>
                  <div><strong>Data Structures:</strong> {myAnalysis.dataStructures?.join(', ')}</div>
                  <div><strong>Time Complexity:</strong> {myAnalysis.estimatedTimeComplexity}</div>
                  <div><strong>Space Complexity:</strong> {myAnalysis.estimatedSpaceComplexity}</div>
                </div>
                {myAnalysis.strengths?.length > 0 && (
                  <div className="text-xs">
                    <strong className="text-emerald-400">Strengths:</strong>
                    <ul className="list-disc list-inside text-slate-300 mt-1">
                      {myAnalysis.strengths.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}
                {myAnalysis.optimizations?.length > 0 && (
                  <div className="text-xs">
                    <strong className="text-amber-300">Optimizations:</strong>
                    <ul className="list-disc list-inside text-slate-300 mt-1">
                      {myAnalysis.optimizations.map((o, i) => <li key={i}>{o}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {mySubmission && (
              <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-2">
                <h3 className="font-display text-base font-bold text-white">Your Submitted Code ({mySubmission.language})</h3>
                <pre className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto max-h-64">
                  <code>{mySubmission.sourceCode}</code>
                </pre>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-violet-400" /> Your AI Interview Transcript & Feedback
            </h3>
            {!myInterview || myInterview.generatedQuestions?.length === 0 ? (
              <div className="text-sm text-slate-400 py-6 text-center space-y-3">
                <p>You have not completed the AI interview for this battle yet.</p>
                <Link
                  to={`/battle/${id}/interview`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
                >
                  Start AI Interview
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {myInterview.generatedQuestions.map((q, idx) => {
                  const ans = (myInterview.submittedAnswers || []).find((a) => a.questionId === q.questionId);
                  const ev = (myInterview.individualEvaluations || []).find((e) => e.questionId === q.questionId);
                  return (
                    <div key={q.questionId} className="rounded-xl bg-[#0b0d16] border border-slate-800 p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-violet-300">
                          Q{idx + 1} • {q.category}
                        </span>
                        {ev && (
                          <span className="text-xs font-mono font-bold text-emerald-400 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> {ev.score}/10
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-white">{q.questionText}</p>
                      <p className="text-xs text-slate-300">
                        <strong className="text-slate-400">Your Answer:</strong> {ans?.answerText || 'Not answered'}
                      </p>
                      {ev?.explanation && (
                        <p className="text-xs text-cyan-300">
                          <strong>AI Feedback:</strong> {ev.explanation}
                        </p>
                      )}
                      {ev?.suggestedImprovement && (
                        <p className="text-xs text-amber-300">
                          <strong>Improvement:</strong> {ev.suggestedImprovement}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

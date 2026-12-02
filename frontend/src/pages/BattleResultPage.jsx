import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Trophy, ShieldAlert, Clock, Cpu, ArrowLeft, Sparkles } from 'lucide-react';
import { battleService } from '../services/battleService';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage, formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import DifficultyBadge from '../components/DifficultyBadge';
import StatusBadge from '../components/StatusBadge';

export default function BattleResultPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    battleService
      .getBattleById(id)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Unable to load battle results'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingSpinner label="Computing battle evaluation..." />;

  if (error || !data?.battle) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error || 'Battle not found'}
        </div>
        <Link to="/battle" className="text-sm text-violet-400">
          ← Back to Battle Lobby
        </Link>
      </div>
    );
  }

  const { battle, violations = [] } = data;
  const result = battle.result || {};
  const winnerId = result.preliminaryWinnerId || battle.winnerId;
  const isDraw = result.isDraw || battle.isDraw;
  const iWon = winnerId && winnerId.toString() === user?.id;

  const participantMap = new Map();
  for (const p of battle.participants || []) {
    const uid = (p.userId?._id || p.userId).toString();
    participantMap.set(uid, p.userId);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/battle" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to Battle Lobby
      </Link>

      {/* Preliminary Outcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#16182b] via-[#1b1730] to-[#111b2b] border border-violet-500/30 p-6 sm:p-8 text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-mono">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Preliminary Battle Result
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white flex items-center justify-center gap-3">
          <Trophy
            className={`w-8 h-8 ${
              isDraw ? 'text-slate-300' : iWon ? 'text-amber-400' : 'text-slate-500'
            }`}
          />
          {isDraw ? 'Preliminary Draw' : iWon ? 'Preliminary Victory!' : 'Preliminary Defeat'}
        </h1>
        <p className="text-sm text-slate-300 max-w-2xl mx-auto">{result.summary || battle.terminationReason}</p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {battle.terminationReason !== 'forfeit_violation' && (
            <Link
              to={`/battle/${id}/interview`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-sm shadow-glow"
            >
              Start AI Technical Interview →
            </Link>
          )}
          <Link
            to={`/battle/${id}/scorecard`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold bg-[#0b0d16] border border-slate-700 hover:border-cyan-500 text-slate-200 text-sm"
          >
            View Final Scorecard
          </Link>
        </div>
      </div>

      {/* Problem Summary */}
      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="font-display text-lg font-bold text-white">{battle.problemId?.title}</span>
          {battle.problemId?.difficulty && <DifficultyBadge difficulty={battle.problemId.difficulty} />}
        </div>
        <div className="text-xs font-mono text-slate-400">
          Ended: {formatDate(battle.endedAt)} • Reason: {battle.terminationReason}
        </div>
      </div>

      {/* Side-by-Side Participant Evaluations */}
      <div className="grid md:grid-cols-2 gap-6">
        {(result.evaluations || []).map((ev) => {
          const uid = ev.userId?.toString();
          const u = participantMap.get(uid);
          const isWinner = winnerId && winnerId.toString() === uid;
          const userViolations = violations.filter((v) => v.userId?.toString() === uid);

          return (
            <div
              key={uid}
              className={`rounded-2xl bg-[#131522] border p-6 space-y-4 ${
                isWinner ? 'border-emerald-500/40' : 'border-slate-800/80'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    {u?.username || 'Participant'} {uid === user?.id ? '(You)' : ''}
                  </h2>
                  <p className="text-xs font-mono text-slate-400">Composite Score: {ev.compositeScore}/100</p>
                </div>
                {isWinner && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    Preliminary Winner
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Submission Status</span>
                <StatusBadge status={ev.submissionStatus} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Test Cases</div>
                  <div className="text-white font-bold mt-1">
                    {ev.passedTestCases}/{ev.totalTestCases}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Code Quality</div>
                  <div className="text-cyan-400 font-bold mt-1">{ev.codeQualityScore}/100</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Runtime
                  </div>
                  <div className="text-white font-bold mt-1">{ev.executionTime} ms</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400 flex items-center gap-1">
                    <Cpu className="w-3 h-3" /> Memory
                  </div>
                  <div className="text-white font-bold mt-1">{ev.memoryUsed} MB</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Est. Time</div>
                  <div className="text-violet-300 font-bold mt-1">{ev.estimatedTimeComplexity}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800">
                  <div className="text-slate-400">Est. Space</div>
                  <div className="text-violet-300 font-bold mt-1">{ev.estimatedSpaceComplexity}</div>
                </div>
              </div>

              {userViolations.length > 0 && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 space-y-1">
                  <div className="text-xs font-semibold text-rose-300 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" /> Anti-Cheat Violations ({userViolations.length})
                  </div>
                  {userViolations.map((v, idx) => (
                    <div key={idx} className="text-[11px] font-mono text-rose-200/80">
                      Strike #{v.violationCount} ({v.violationType}) — {formatDate(v.timestamp)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

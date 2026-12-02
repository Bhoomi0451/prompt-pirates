import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Play,
  Send,
  RotateCcw,
  Clock,
  ShieldAlert,
  Wifi,
  WifiOff,
  CheckCircle2,
  XCircle,
  Terminal,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';
import { battleService } from '../services/battleService';
import { getSocket } from '../services/socketService';
import { useAuth } from '../hooks/useAuth';
import {
  LANGUAGE_LABELS,
  MONACO_LANGUAGE_MAP,
  extractErrorMessage,
} from '../utils/formatters';
import DifficultyBadge from '../components/DifficultyBadge';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

function formatCountdown(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function BattleArenaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [battle, setBattle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [useCustomInput, setUseCustomInput] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bottomTab, setBottomTab] = useState('results'); // 'results' | 'console'
  const [evalResult, setEvalResult] = useState(null);

  // Server-synchronized timer
  const serverOffsetRef = useRef(0); // serverMs - clientMs
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [countdownSeconds, setCountdownSeconds] = useState(null);

  // Real-time connection & progress
  const [connections, setConnections] = useState({});
  const [mySubmission, setMySubmission] = useState(null);
  const [opponentSubmitted, setOpponentSubmitted] = useState(false);

  // Anti-cheat state
  const [violations, setViolations] = useState([]);
  const [warningModal, setWarningModal] = useState(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const lastViolationReportRef = useRef(0);

  const loadBattleState = useCallback(async () => {
    try {
      const data = await battleService.getBattleById(id);
      const b = data.battle;
      setBattle(b);

      if (data.serverTime) {
        serverOffsetRef.current = new Date(data.serverTime).getTime() - Date.now();
      }

      if (b.status === 'COMPLETED' || b.status === 'CANCELLED') {
        navigate(`/battle/${id}/result`, { replace: true });
        return;
      }

      const connMap = {};
      for (const p of b.participants) {
        const uid = p.userId?._id || p.userId;
        connMap[uid] = Boolean(p.connected);
        if (uid !== user?.id && p.submitted) {
          setOpponentSubmitted(true);
        }
      }
      setConnections(connMap);
      setMySubmission(data.mySubmission || null);
      setViolations(data.myViolations || []);

      // Initialize editor code once if empty
      setCode((prev) => prev || b.problemId?.starterCode?.javascript || '');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load battle arena'));
    } finally {
      setLoading(false);
    }
  }, [id, navigate, user?.id]);

  useEffect(() => {
    loadBattleState();
  }, [loadBattleState]);

  // Socket.IO synchronization
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !id) return;

    const joinRoom = () => {
      socket.emit('battle:join', { battleId: id }, (ack) => {
        if (ack?.success && ack.serverTime) {
          serverOffsetRef.current = new Date(ack.serverTime).getTime() - Date.now();
        }
      });
    };

    joinRoom();
    socket.on('connect', joinRoom);

    const onCountdown = (payload) => {
      if (payload.battleId !== id) return;
      setCountdownSeconds(payload.countdownSeconds || 5);
      setBattle((prev) => (prev ? { ...prev, status: 'COUNTDOWN' } : prev));
    };

    const onStarted = (payload) => {
      if (payload.battleId !== id) return;
      if (payload.serverTime) {
        serverOffsetRef.current = new Date(payload.serverTime).getTime() - Date.now();
      }
      setCountdownSeconds(null);
      setBattle((prev) =>
        prev
          ? {
              ...prev,
              status: 'ACTIVE',
              startedAt: payload.startedAt,
              expiresAt: payload.expiresAt,
            }
          : prev
      );
      loadBattleState();
    };

    const onConnectionUpdate = (payload) => {
      if (payload.battleId !== id) return;
      setConnections((prev) => ({ ...prev, [payload.userId]: payload.connected }));
    };

    const onSubmissionUpdate = (payload) => {
      if (payload.battleId !== id) return;
      if (payload.userId !== user?.id) {
        setOpponentSubmitted(true);
      }
    };

    const onViolation = (payload) => {
      if (payload.battleId !== id) return;
      setViolations((prev) => [
        ...prev,
        {
          violationCount: payload.violationCount,
          violationType: payload.violationType,
          timestamp: payload.timestamp,
        },
      ]);
      setWarningModal({
        count: payload.violationCount,
        message: payload.message,
      });
    };

    const onTerminated = (payload) => {
      if (payload.battleId !== id) return;
      setWarningModal({
        count: 3,
        message: payload.message || 'Battle terminated due to anti-cheat violations.',
      });
    };

    const onCompleted = (payload) => {
      if (payload.battleId !== id) return;
      navigate(`/battle/${id}/result`, { replace: true });
    };

    socket.on('battle:countdown', onCountdown);
    socket.on('battle:started', onStarted);
    socket.on('battle:connection_update', onConnectionUpdate);
    socket.on('battle:submission_update', onSubmissionUpdate);
    socket.on('battle:violation', onViolation);
    socket.on('battle:terminated', onTerminated);
    socket.on('battle:completed', onCompleted);

    return () => {
      socket.emit('battle:leave_room', { battleId: id });
      socket.off('connect', joinRoom);
      socket.off('battle:countdown', onCountdown);
      socket.off('battle:started', onStarted);
      socket.off('battle:connection_update', onConnectionUpdate);
      socket.off('battle:submission_update', onSubmissionUpdate);
      socket.off('battle:violation', onViolation);
      socket.off('battle:terminated', onTerminated);
      socket.off('battle:completed', onCompleted);
    };
  }, [id, loadBattleState, navigate, user?.id]);

  // Server-synchronized countdown interval
  useEffect(() => {
    const tick = () => {
      if (battle?.status === 'COUNTDOWN' && countdownSeconds !== null) {
        setCountdownSeconds((c) => (c !== null && c > 0 ? c - 1 : 0));
      }
      if (battle?.expiresAt && ['ACTIVE', 'SUBMITTED'].includes(battle.status)) {
        const serverNow = Date.now() + serverOffsetRef.current;
        const diffSec = Math.max(0, Math.floor((new Date(battle.expiresAt).getTime() - serverNow) / 1000));
        setRemainingSeconds(diffSec);
      }
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [battle?.expiresAt, battle?.status, countdownSeconds]);

  // Anti-cheating tab visibility & window focus monitor
  useEffect(() => {
    if (!battle || !['ACTIVE', 'SUBMITTED'].includes(battle.status)) return;

    const triggerViolation = async (violationType, details) => {
      const now = Date.now();
      if (now - lastViolationReportRef.current < 1500) return;
      lastViolationReportRef.current = now;

      try {
        const res = await battleService.reportViolation(id, { violationType, details });
        if (!res.deduplicated && !res.ignored && res.message) {
          setWarningModal({ count: res.violationCount, message: res.message });
          setViolations((prev) => {
            const exists = prev.some((v) => v.violationCount === res.violationCount);
            return exists
              ? prev
              : [
                  ...prev,
                  {
                    violationCount: res.violationCount,
                    violationType,
                    timestamp: new Date().toISOString(),
                  },
                ];
          });
          if (res.terminated) {
            setTimeout(() => navigate(`/battle/${id}/result`, { replace: true }), 1200);
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerViolation('tab_hidden', 'Document became hidden during active battle');
      }
    };

    const handleWindowBlur = () => {
      triggerViolation('window_blur', 'Browser window lost focus during active battle');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [battle, id, navigate]);

  const handleLanguageChange = (lang) => {
    setLanguage(lang);
    if (battle?.problemId?.starterCode?.[lang]) {
      setCode(battle.problemId.starterCode[lang]);
    }
  };

  const handleReset = () => {
    if (battle?.problemId?.starterCode?.[language]) {
      setCode(battle.problemId.starterCode[language]);
    }
  };

  const handleRun = async () => {
    setRunning(true);
    setError('');
    try {
      const data = await battleService.runCode(id, {
        language,
        sourceCode: code,
        customInput: useCustomInput ? customInput : undefined,
      });
      setEvalResult({ ...data.result, mode: data.mode });
      if (data.result.consoleOutput || data.result.error) {
        setBottomTab(data.mode === 'custom' ? 'console' : 'results');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Execution failed'));
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (mySubmission) return;
    setSubmitting(true);
    setError('');
    try {
      const data = await battleService.submitCode(id, {
        language,
        sourceCode: code,
      });
      setMySubmission(data.submission);
      setEvalResult({
        status: data.submission.submissionStatus,
        testCaseResults: data.submission.testCaseResults,
        passedTestCases: data.submission.passedTestCases,
        totalTestCases: data.submission.totalTestCases,
        executionTime: data.submission.executionTime,
        memoryUsed: data.submission.memoryUsed,
        mode: 'submit',
      });
      if (data.bothSubmitted) {
        navigate(`/battle/${id}/result`, { replace: true });
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Submission failed'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Entering Battle Arena..." />;

  if (error && !battle) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center space-y-4">
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>
        <button onClick={() => navigate('/battle')} className="text-sm text-violet-400 hover:underline">
          ← Back to Battle Lobby
        </button>
      </div>
    );
  }

  const problem = battle?.problemId;
  const meParticipant = battle?.participants.find((p) => (p.userId?._id || p.userId) === user?.id);
  const oppParticipant = battle?.participants.find((p) => (p.userId?._id || p.userId) !== user?.id);
  const myId = meParticipant?.userId?._id || user?.id;
  const oppId = oppParticipant?.userId?._id;
  const strikeCount = violations.length;

  return (
    <div className="max-w-[1700px] mx-auto px-3 py-3 space-y-3">
      {/* Warning Modal / Banner */}
      {warningModal && (
        <div
          className={`rounded-xl p-4 border flex items-center justify-between gap-4 ${
            warningModal.count >= 2
              ? 'bg-rose-500/15 border-rose-500/50 text-rose-200'
              : 'bg-amber-500/15 border-amber-500/50 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-semibold text-sm">{warningModal.message}</p>
              <p className="text-xs opacity-80">
                Anti-cheat strike {warningModal.count}/3 recorded on the server.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWarningModal(null)}
            className="px-3 py-1 rounded-lg bg-black/30 text-xs font-medium hover:bg-black/50"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* Waiting Room / Countdown Overlay Banner */}
      {battle?.status === 'WAITING' && (
        <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">Waiting for opponent to join...</p>
            <p className="text-xs text-slate-300 font-mono mt-0.5">
              Invite Code: <span className="text-cyan-300 font-bold">{battle.inviteCode}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/battle/join/${battle.inviteCode}`);
                setCopiedInvite(true);
                setTimeout(() => setCopiedInvite(false), 2000);
              }}
              className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedInvite ? 'Copied Link' : 'Copy Invite Link'}
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await battleService.cancelBattle(id);
                  navigate('/battle', { replace: true });
                } catch (err) {
                  setError(extractErrorMessage(err, 'Unable to cancel waiting room'));
                }
              }}
              className="px-3.5 py-2 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 text-xs font-semibold"
            >
              Cancel Room
            </button>
          </div>
        </div>
      )}

      {battle?.status === 'COUNTDOWN' && (
        <div className="rounded-xl bg-violet-600/20 border border-violet-500/40 p-4 text-center">
          <p className="font-display text-lg font-bold text-white">
            Opponent Matched! Battle starting in{' '}
            <span className="text-cyan-400 font-mono">{countdownSeconds ?? 5}s</span>...
          </p>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>
      )}

      {/* Main 3-Column Arena + Bottom Console */}
      <div className="grid lg:grid-cols-12 gap-3">
        {/* LEFT PANEL: Problem Details */}
        <div className="lg:col-span-3 rounded-2xl bg-[#131522] border border-slate-800/80 p-4 overflow-y-auto max-h-[620px] space-y-4">
          <div className="space-y-2 border-b border-slate-800/80 pb-3">
            <h1 className="font-display text-lg font-bold text-white">{problem?.title}</h1>
            <div className="flex items-center gap-2 flex-wrap">
              {problem?.difficulty && <DifficultyBadge difficulty={problem.difficulty} />}
              {problem?.topic && (
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">{problem.topic}</span>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 whitespace-pre-line leading-relaxed">
            {problem?.description}
          </p>

          {problem?.examples?.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Examples</h3>
              {problem.examples.map((ex, i) => (
                <div key={i} className="rounded-xl bg-[#0b0d16] border border-slate-800/80 p-3 font-mono text-xs space-y-1">
                  <div className="text-cyan-300">In: {ex.input}</div>
                  <div className="text-emerald-300">Out: {ex.output}</div>
                </div>
              ))}
            </div>
          )}

          {problem?.constraints?.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Constraints</h3>
              <ul className="list-disc list-inside text-xs font-mono text-slate-400 space-y-1">
                {problem.constraints.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {problem?.visibleTestCases?.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Visible Test Cases</h3>
              {problem.visibleTestCases.map((tc, idx) => (
                <div key={idx} className="rounded-lg bg-[#0b0d16] border border-slate-800 p-2.5 font-mono text-[11px]">
                  <div className="text-slate-400 truncate">Case #{idx + 1}: {tc.displayInput || tc.input}</div>
                  <div className="text-emerald-400 truncate">Expected: {tc.expectedOutput}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* CENTER PANEL: Monaco Editor & Controls */}
        <div className="lg:col-span-6 flex flex-col gap-3">
          <div className="rounded-xl bg-[#131522] border border-slate-800/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                disabled={Boolean(mySubmission)}
                className="px-2.5 py-1.5 rounded-lg bg-[#0b0d16] border border-slate-700 text-xs font-mono text-cyan-300"
              >
                {Object.entries(LANGUAGE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleReset}
                disabled={Boolean(mySubmission)}
                title="Reset Code"
                aria-label="Reset Code"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0b0d16] border border-slate-800 text-xs text-slate-400 hover:text-white disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer ml-1">
                <input
                  type="checkbox"
                  checked={useCustomInput}
                  onChange={(e) => setUseCustomInput(e.target.checked)}
                  className="rounded border-slate-700 bg-[#0b0d16] text-violet-500"
                />
                Custom Input
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRun}
                disabled={running || submitting || !['ACTIVE', 'SUBMITTED'].includes(battle?.status)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-white"
              >
                <Play className="w-3.5 h-3.5 text-cyan-400" />
                {running ? 'Running...' : 'Run Code'}
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={
                  submitting ||
                  running ||
                  Boolean(mySubmission) ||
                  !['ACTIVE', 'SUBMITTED'].includes(battle?.status)
                }
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-50 text-xs font-semibold text-white shadow-glow"
              >
                <Send className="w-3.5 h-3.5" />
                {mySubmission ? 'Submitted' : submitting ? 'Submitting...' : 'Submit Code'}
              </button>
            </div>
          </div>

          {useCustomInput && (
            <div className="rounded-xl bg-[#131522] border border-slate-800/80 p-3">
              <label className="block text-[11px] font-mono text-slate-400 mb-1">
                Custom Input (JSON array of arguments, e.g. [[2,7,11,15], 9])
              </label>
              <textarea
                rows={2}
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="[[2,7,11,15], 9]"
                className="w-full px-3 py-1.5 rounded-lg bg-[#0b0d16] border border-slate-800 text-xs font-mono text-white"
              />
            </div>
          )}

          <div className="flex-1 min-h-[380px] rounded-2xl overflow-hidden border border-slate-800/80 bg-[#1e1e1e]">
            <Editor
              height="100%"
              language={MONACO_LANGUAGE_MAP[language] || 'javascript'}
              theme="vs-dark"
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{
                readOnly: Boolean(mySubmission),
                minimap: { enabled: false },
                fontSize: 13.5,
                fontFamily: 'JetBrains Mono, monospace',
                scrollBeyondLastLine: false,
                automaticLayout: true,
                padding: { top: 12 },
              }}
            />
          </div>
        </div>

        {/* RIGHT PANEL: Profiles, Server Timer, Progress & Anti-Cheat */}
        <div className="lg:col-span-3 space-y-3">
          {/* Synchronized Countdown Timer */}
          <div className="rounded-2xl bg-[#131522] border border-violet-500/30 p-4 text-center">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              Server Battle Timer ({battle?.status})
            </div>
            <div className="font-mono text-3xl font-bold text-white mt-1">
              {battle?.status === 'ACTIVE' || battle?.status === 'SUBMITTED'
                ? formatCountdown(remainingSeconds)
                : formatCountdown(battle?.duration || 1800)}
            </div>
          </div>

          {/* Participants Status */}
          <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Combatants</h3>

            {/* You */}
            <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-white">
                  {meParticipant?.userId?.username || user?.username} <span className="text-violet-400">(You)</span>
                </p>
                <p className="text-[11px] font-mono text-slate-400">
                  {mySubmission ? `Submitted (${mySubmission.submissionStatus})` : 'Coding...'}
                </p>
              </div>
              {connections[myId] !== false ? (
                <Wifi className="w-4 h-4 text-emerald-400" title="Connected" />
              ) : (
                <WifiOff className="w-4 h-4 text-rose-400" title="Disconnected" />
              )}
            </div>

            {/* Opponent */}
            <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800 flex items-center justify-between">
              {oppParticipant ? (
                <>
                  <div>
                    <p className="text-xs font-semibold text-white">{oppParticipant.userId?.username}</p>
                    <p className="text-[11px] font-mono text-cyan-400">
                      {opponentSubmitted ? 'Submitted!' : 'In Progress...'}
                    </p>
                  </div>
                  {connections[oppId] ? (
                    <Wifi className="w-4 h-4 text-emerald-400" title="Opponent Connected" />
                  ) : (
                    <WifiOff className="w-4 h-4 text-amber-400" title="Opponent Offline" />
                  )}
                </>
              ) : (
                <p className="text-xs text-slate-500">Waiting for opponent...</p>
              )}
            </div>
          </div>

          {/* Anti-Cheating Status Panel */}
          <div className="rounded-2xl bg-[#131522] border border-amber-500/25 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" /> Anti-Cheat Monitor
              </h3>
              <span
                className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                  strikeCount === 0
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : strikeCount < 3
                    ? 'bg-amber-500/15 text-amber-300'
                    : 'bg-rose-500/15 text-rose-400'
                }`}
              >
                Strikes: {strikeCount}/3
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Tab switches and window focus losses are tracked on the server. 3 strikes result in automatic forfeit.
            </p>
            <p className="text-[10px] text-slate-500 italic">
              Note: Browser monitoring detects tab/focus changes only and cannot detect every external form of cheating.
            </p>
          </div>
        </div>
      </div>

      {/* BOTTOM PANEL: Test Results & Console Output */}
      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800/80 bg-[#0e101a]">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setBottomTab('results')}
              className={`text-xs font-medium py-1 border-b-2 ${
                bottomTab === 'results' ? 'border-violet-500 text-white' : 'border-transparent text-slate-400'
              }`}
            >
              Test Case Results
            </button>
            <button
              type="button"
              onClick={() => setBottomTab('console')}
              className={`text-xs font-medium py-1 border-b-2 inline-flex items-center gap-1 ${
                bottomTab === 'console' ? 'border-violet-500 text-white' : 'border-transparent text-slate-400'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" /> Console Output
            </button>
          </div>
          {evalResult && (
            <div className="flex items-center gap-3 text-xs font-mono">
              {evalResult.status && <StatusBadge status={evalResult.status} />}
              {evalResult.executionTime !== undefined && (
                <span className="text-slate-400">{evalResult.executionTime} ms</span>
              )}
              {evalResult.memoryUsed !== undefined && (
                <span className="text-slate-400">{evalResult.memoryUsed} MB</span>
              )}
            </div>
          )}
        </div>

        <div className="p-4 max-h-56 overflow-y-auto">
          {!evalResult ? (
            <p className="text-xs text-slate-400">
              Run your code to inspect test case results and console output, or Submit when ready.
            </p>
          ) : bottomTab === 'console' ? (
            <pre className="text-xs font-mono text-slate-300 whitespace-pre-wrap">
              {evalResult.error
                ? `Error: ${evalResult.error}`
                : evalResult.mode === 'custom'
                ? `Output: ${evalResult.output}\n${evalResult.consoleOutput ? `Logs:\n${evalResult.consoleOutput}` : ''}`
                : evalResult.consoleOutput || 'No console output.'}
            </pre>
          ) : evalResult.mode === 'custom' ? (
            <div className="text-xs font-mono space-y-1">
              <div className="text-emerald-300">Custom Output: {evalResult.output || '—'}</div>
              {evalResult.error && <div className="text-rose-300">Error: {evalResult.error}</div>}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(evalResult.testCaseResults || []).map((tc) => (
                <div
                  key={tc.testCaseIndex}
                  className={`rounded-xl p-3 border text-xs font-mono space-y-1 ${
                    tc.passed ? 'bg-emerald-500/5 border-emerald-500/25' : 'bg-rose-500/5 border-rose-500/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-200 inline-flex items-center gap-1">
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
                      <div className="text-emerald-300 truncate">Exp: {tc.expectedOutput}</div>
                      {tc.actualOutput && <div className="text-slate-200 truncate">Act: {tc.actualOutput}</div>}
                    </>
                  )}
                  {tc.error && <div className="text-rose-300 break-words">Err: {tc.error}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

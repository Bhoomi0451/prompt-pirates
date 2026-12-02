import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Swords,
  Search,
  Lock,
  Copy,
  Check,
  Loader2,
  ArrowRight,
  Clock,
  Trophy,
  AlertCircle,
  XCircle,
} from 'lucide-react';
import { battleService } from '../services/battleService';
import { problemService } from '../services/problemService';
import { getSocket } from '../services/socketService';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage, formatDate } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import DifficultyBadge from '../components/DifficultyBadge';

export default function BattleLobbyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [problems, setProblems] = useState([]);
  const [activeBattle, setActiveBattle] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');

  // Random Matchmaking
  const [inQueue, setInQueue] = useState(false);
  const [queueLoading, setQueueLoading] = useState(false);

  // Private Battle Creator
  const [privateConfig, setPrivateConfig] = useState({
    problemId: '',
    difficulty: '',
    duration: 1800,
  });
  const [createdRoom, setCreatedRoom] = useState(null);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [copied, setCopied] = useState(false);

  // Join Private Room
  const [inviteInput, setInviteInput] = useState('');
  const [joiningRoom, setJoiningRoom] = useState(false);

  useEffect(() => {
    let active = true;
    async function initLobby() {
      try {
        const [probsRes, activeRes, histRes, queueRes] = await Promise.all([
          problemService.getProblems({ limit: 50 }),
          battleService.getActiveBattle(),
          battleService.getBattleHistory(),
          battleService.getMatchmakingStatus(),
        ]);

        if (!active) return;
        setProblems(probsRes.problems || []);
        setActiveBattle(activeRes.activeBattle);
        setHistory(histRes.battles || []);
        setInQueue(Boolean(queueRes.inQueue));
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load Battle Lobby'));
      } finally {
        if (active) setLoading(false);
      }
    }
    initLobby();

    const socket = getSocket();
    const handleMatched = (payload) => {
      if (payload?.battleId) {
        navigate(`/battle/${payload.battleId}`);
      }
    };

    if (socket) {
      socket.on('battle:matched', handleMatched);
    }

    return () => {
      active = false;
      if (socket) {
        socket.off('battle:matched', handleMatched);
      }
    };
  }, [navigate]);

  const handleFindOpponent = async () => {
    setError('');
    setQueueLoading(true);
    try {
      const res = await battleService.joinMatchmaking();
      if (res.alreadyInBattle || res.matched) {
        navigate(`/battle/${res.battleId}`);
        return;
      }
      setInQueue(true);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to join matchmaking'));
    } finally {
      setQueueLoading(false);
    }
  };

  const handleCancelQueue = async () => {
    setQueueLoading(true);
    try {
      await battleService.leaveMatchmaking();
      setInQueue(false);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to leave queue'));
    } finally {
      setQueueLoading(false);
    }
  };

  const handleCreatePrivate = async (e) => {
    e.preventDefault();
    setError('');
    setCreatingRoom(true);
    try {
      const res = await battleService.createPrivateBattle(privateConfig);
      setCreatedRoom(res.battle);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to create private room'));
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinPrivate = async (e) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;
    setError('');
    setJoiningRoom(true);
    try {
      const code = inviteInput.trim().split('/').pop();
      const res = await battleService.joinPrivateBattle(code);
      navigate(`/battle/${res.battleId}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to join private battle'));
    } finally {
      setJoiningRoom(false);
    }
  };

  const handleCancelWaitingRoom = async () => {
    if (!createdRoom) return;
    try {
      await battleService.cancelBattle(createdRoom.id);
      setCreatedRoom(null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to cancel room'));
    }
  };

  const copyInviteLink = () => {
    if (!createdRoom) return;
    const url = `${window.location.origin}/battle/join/${createdRoom.inviteCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return <LoadingSpinner label="Connecting to Battle Arena..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white flex items-center gap-3">
            <Swords className="w-7 h-7 text-violet-400" />
            1v1 Coding Battle Arena
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Compete head-to-head in real time on the same DSA problem with synchronized server timers.
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-[#131522] border border-slate-800 text-xs font-mono text-cyan-400">
          Your ELO: <span className="font-bold text-white">{user?.rating ?? 1200}</span>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Reconnect Banner if Active Battle Exists */}
      {activeBattle && (
        <div className="rounded-2xl bg-gradient-to-r from-violet-600/20 to-cyan-600/20 border border-violet-500/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-cyan-300">Active Battle Detected</p>
            <h2 className="font-display text-lg font-bold text-white mt-0.5">
              You have an ongoing {activeBattle.battleType} battle ({activeBattle.status})
            </h2>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {activeBattle.status === 'WAITING' && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await battleService.cancelBattle(activeBattle.id);
                    setActiveBattle(null);
                    setCreatedRoom(null);
                  } catch (err) {
                    setError(extractErrorMessage(err, 'Failed to cancel battle'));
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 transition-colors"
              >
                <XCircle className="w-4 h-4" /> Cancel Room
              </button>
            )}
            <Link
              to={`/battle/${activeBattle.id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold bg-violet-600 hover:bg-violet-500 text-white shadow-glow transition-all"
            >
              Reconnect to Battle <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Two Battle Modes */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Mode A: Random Matchmaking */}
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-mono">
              Mode A • Random Matchmaking
            </div>
            <h2 className="font-display text-2xl font-bold text-white">Find an Opponent</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Enter the live matchmaking queue. Once another developer joins, both of you are automatically assigned
              the same DSA problem for a 30-minute ranked 1v1 battle.
            </p>
          </div>

          {inQueue ? (
            <div className="rounded-xl bg-[#0b0d16] border border-violet-500/30 p-5 space-y-4">
              <div className="flex items-center gap-3 text-violet-300">
                <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
                <div>
                  <p className="font-semibold text-white text-sm">Searching for an opponent...</p>
                  <p className="text-xs text-slate-400">You will enter the arena automatically when matched.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelQueue}
                disabled={queueLoading}
                className="w-full py-2.5 rounded-xl border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 text-sm font-medium transition-colors"
              >
                Cancel Search
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleFindOpponent}
              disabled={queueLoading || Boolean(activeBattle)}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-50 text-white shadow-glow transition-all"
            >
              <Search className="w-4 h-4" />
              {queueLoading ? 'Joining Queue...' : 'Find Opponent'}
            </button>
          )}
        </div>

        {/* Mode B: Private Battle */}
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
              Mode B • Private Battle
            </div>
            <h2 className="font-display text-2xl font-bold text-white">Private Room & Invite Link</h2>
            <p className="text-sm text-slate-400">
              Choose the problem, difficulty, and duration, then share the invite code with a friend.
            </p>
          </div>

          {createdRoom ? (
            <div className="rounded-xl bg-[#0b0d16] border border-cyan-500/30 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-cyan-400">WAITING FOR OPPONENT</span>
                <button
                  type="button"
                  onClick={handleCancelWaitingRoom}
                  className="text-xs text-rose-400 hover:text-rose-300 inline-flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" /> Cancel
                </button>
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{createdRoom.problemTitle}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Difficulty: {createdRoom.difficulty} • Duration: {Math.round(createdRoom.duration / 60)} mins
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={`${window.location.origin}/battle/join/${createdRoom.inviteCode}`}
                  className="flex-1 px-3 py-2 rounded-lg bg-[#131522] border border-slate-700 text-xs font-mono text-slate-200"
                />
                <button
                  type="button"
                  onClick={copyInviteLink}
                  className="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Invite Code: <span className="text-white font-bold">{createdRoom.inviteCode}</span>
              </p>
              <Link
                to={`/battle/${createdRoom.id}`}
                className="block text-center py-2.5 rounded-xl bg-violet-600/20 border border-violet-500/40 text-violet-200 text-xs font-semibold hover:bg-violet-600/30"
              >
                Enter Waiting Room →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleCreatePrivate} className="space-y-3.5">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">Question (optional)</label>
                  <select
                    value={privateConfig.problemId}
                    onChange={(e) => setPrivateConfig({ ...privateConfig, problemId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-slate-200"
                  >
                    <option value="">Random Question</option>
                    {problems.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.title} ({p.difficulty})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Duration</label>
                  <select
                    value={privateConfig.duration}
                    onChange={(e) =>
                      setPrivateConfig({ ...privateConfig, duration: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-slate-200"
                  >
                    <option value={900}>15 mins</option>
                    <option value={1800}>30 mins</option>
                    <option value={2700}>45 mins</option>
                    <option value={3600}>60 mins</option>
                  </select>
                </div>
              </div>

              {!privateConfig.problemId && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Difficulty Filter</label>
                  <select
                    value={privateConfig.difficulty}
                    onChange={(e) => setPrivateConfig({ ...privateConfig, difficulty: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-slate-200"
                  >
                    <option value="">Any Difficulty</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={creatingRoom || Boolean(activeBattle)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm transition-all"
              >
                <Lock className="w-4 h-4" />
                {creatingRoom ? 'Creating Room...' : 'Create Private Room'}
              </button>
            </form>
          )}

          {/* Join by Invite Code */}
          <form onSubmit={handleJoinPrivate} className="pt-4 border-t border-slate-800/80 flex gap-2">
            <input
              type="text"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value)}
              placeholder="Paste invite code or link (e.g. A1B2C3D4)"
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs font-mono text-white placeholder-slate-500"
            />
            <button
              type="submit"
              disabled={joiningRoom || !inviteInput.trim()}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-white"
            >
              {joiningRoom ? 'Joining...' : 'Join'}
            </button>
          </form>
        </div>
      </div>

      {/* Past Battles */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">Recent Completed Battles</h2>
        {history.length === 0 ? (
          <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-8 text-center text-sm text-slate-400">
            No completed battles yet. Challenge an opponent above!
          </div>
        ) : (
          <div className="rounded-2xl bg-[#131522] border border-slate-800/80 divide-y divide-slate-800/70">
            {history.map((b) => {
              const won = b.winnerId && b.winnerId.toString() === user?.id;
              return (
                <Link
                  key={b._id}
                  to={`/battle/${b._id}/result`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    <Trophy
                      className={`w-4 h-4 ${
                        b.isDraw ? 'text-slate-400' : won ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    />
                    <span className="font-medium text-white">{b.problemId?.title || 'DSA Challenge'}</span>
                    {b.problemId?.difficulty && <DifficultyBadge difficulty={b.problemId.difficulty} />}
                    <span
                      className={`text-xs font-mono px-2 py-0.5 rounded-full ${
                        b.isDraw
                          ? 'bg-slate-700/50 text-slate-300'
                          : won
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {b.isDraw ? 'Draw' : won ? 'Preliminary Win' : 'Preliminary Loss'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatDate(b.endedAt)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

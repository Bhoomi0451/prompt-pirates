import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Brain,
  Target,
  CheckCircle2,
  Circle,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  Award,
} from 'lucide-react';
import { skillService } from '../services/skillService';
import { extractErrorMessage } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import DifficultyBadge from '../components/DifficultyBadge';

function TopicRadarChart({ topicStats }) {
  const subset = (topicStats || []).slice(0, 8);
  if (subset.length < 3) return null;

  const cx = 140;
  const cy = 140;
  const maxR = 95;
  const n = subset.length;

  const getPoint = (idx, pct) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    const r = (Math.max(10, pct) / 100) * maxR;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  const polygonPoints = subset
    .map((t, i) => getPoint(i, t.accuracy).join(','))
    .join(' ');

  return (
    <svg viewBox="0 0 280 280" className="w-full max-w-[270px] mx-auto">
      {[25, 50, 75, 100].map((ring) => {
        const pts = subset.map((_, i) => getPoint(i, ring).join(',')).join(' ');
        return (
          <polygon
            key={ring}
            points={pts}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="1"
          />
        );
      })}
      {subset.map((t, i) => {
        const [x, y] = getPoint(i, 100);
        const [lx, ly] = getPoint(i, 122);
        return (
          <g key={t.topic}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(148, 163, 184, 0.16)" strokeWidth="1" />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-slate-400 text-[9px] font-mono"
            >
              {t.topic.split(' ')[0]}
            </text>
          </g>
        );
      })}
      <polygon
        points={polygonPoints}
        fill="rgba(139, 92, 246, 0.28)"
        stroke="#06b6d4"
        strokeWidth="2"
      />
    </svg>
  );
}

export default function SkillAnalysisPage() {
  const [analysis, setAnalysis] = useState(null);
  const [roadmap, setRoadmap] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    skillService
      .getAnalysis()
      .then((res) => {
        if (active) {
          setAnalysis(res.analysis);
          setRoadmap(res.roadmap || []);
        }
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load skill analysis'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRefreshRoadmap = async () => {
    setRefreshing(true);
    try {
      const res = await skillService.refreshRoadmap(true);
      setRoadmap(res.roadmap || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to refresh roadmap'));
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleRec = async (rec) => {
    try {
      const res = await skillService.toggleRecommendation(rec._id, !rec.completed);
      setRoadmap((prev) => prev.map((r) => (r._id === rec._id ? { ...r, completed: res.recommendation.completed } : r)));
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Analyzing your DSA skills & building roadmap..." />;

  const overall = analysis?.overall || {};
  const completedCount = roadmap.filter((r) => r.completed).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-cyan-400">Personal Telemetry</p>
          <h1 className="font-display text-3xl font-bold text-white flex items-center gap-3 mt-1">
            <Brain className="w-7 h-7 text-violet-400" />
            MY SKILL ANALYSIS
          </h1>
        </div>
        <button
          type="button"
          disabled={refreshing}
          onClick={handleRefreshRoadmap}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold shadow-glow"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh AI Roadmap'}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{error}</div>
      )}

      {/* Overall Performance KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4">
          <div className="text-slate-400">Attempted</div>
          <div className="font-mono text-2xl font-bold text-white mt-1">{overall.totalAttempted ?? 0}</div>
        </div>
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4">
          <div className="text-slate-400">Solved</div>
          <div className="font-mono text-2xl font-bold text-emerald-400 mt-1">{overall.totalSolved ?? 0}</div>
        </div>
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4">
          <div className="text-slate-400">Accuracy</div>
          <div className="font-mono text-2xl font-bold text-cyan-400 mt-1">{overall.overallAccuracy ?? 0}%</div>
        </div>
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4">
          <div className="text-slate-400">Total Battles</div>
          <div className="font-mono text-2xl font-bold text-white mt-1">{overall.totalBattles ?? 0}</div>
        </div>
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4">
          <div className="text-slate-400">Avg Coding</div>
          <div className="font-mono text-2xl font-bold text-violet-300 mt-1">{overall.avgCodingScore ?? 0}%</div>
        </div>
        <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-4">
          <div className="text-slate-400">Avg Interview</div>
          <div className="font-mono text-2xl font-bold text-amber-300 mt-1">{overall.avgInterviewScore ?? 0}/40</div>
        </div>
      </div>

      {/* Charts: Radar, Conceptual Understanding & Strongest/Weakest */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Topic Accuracy Radar</h2>
          <TopicRadarChart topicStats={analysis?.topicStats} />
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white">Conceptual Understanding</h2>
          {Object.entries(analysis?.conceptualUnderstanding || {}).map(([key, val]) => (
            <div key={key} className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-300 capitalize">
                <span>{key.replace(/([A-Z])/g, ' $1')}</span>
                <span className="font-mono text-cyan-400">{val}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full" style={{ width: `${val}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" /> Strongest vs Weakest
          </h2>
          <div className="space-y-2 text-xs">
            <p className="text-emerald-400 font-semibold flex items-center gap-1">
              <Award className="w-3.5 h-3.5" /> Strongest Topics
            </p>
            {(analysis?.strongestTopics || []).length === 0 ? (
              <p className="text-slate-500">Complete at least 2 problems in a topic to rank strengths.</p>
            ) : (
              analysis.strongestTopics.map((t) => (
                <div key={t.topic} className="flex justify-between p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <span className="text-slate-200">{t.topic}</span>
                  <span className="font-mono text-emerald-300">{t.accuracy}%</span>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2 text-xs pt-2">
            <p className="text-amber-300 font-semibold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Topics Needing Improvement
            </p>
            {(analysis?.weakestTopics || []).length === 0 ? (
              <p className="text-slate-500">No weak topics identified yet.</p>
            ) : (
              analysis.weakestTopics.map((t) => (
                <div key={t.topic} className="flex justify-between p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <span className="text-slate-200">{t.topic}</span>
                  <span className="font-mono text-amber-300">{t.accuracy}%</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 14-Topic Matrix */}
      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-white">14-Topic Skill Matrix</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(analysis?.topicStats || []).map((t) => (
            <div key={t.topic} className="p-3.5 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">{t.topic}</span>
                <span className="font-mono text-cyan-400">{t.accuracy}%</span>
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Solved: {t.solved}/{t.attempted} • Battles: {t.battlesPlayed}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Code: {t.avgCodingScore}% • Int: {t.avgInterviewScore}%
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* YOUR IMPROVEMENT ROADMAP */}
      <div className="rounded-2xl bg-[#131522] border border-violet-500/30 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2.5">
              <Target className="w-6 h-6 text-cyan-400" />
              YOUR IMPROVEMENT ROADMAP
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Personalized study goals generated from your real submission, battle, and interview history.
            </p>
          </div>
          <div className="text-xs font-mono text-emerald-400">
            Progress: {completedCount}/{roadmap.length} completed
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {roadmap.map((rec) => (
            <div
              key={rec._id}
              className={`rounded-xl p-5 border space-y-3 transition-all ${
                rec.completed
                  ? 'bg-emerald-500/5 border-emerald-500/30 opacity-80'
                  : 'bg-[#0b0d16] border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-violet-500/15 text-violet-300">
                    {rec.topic} • {rec.priority} priority
                  </span>
                  <h3 className="font-display text-base font-bold text-white mt-2">{rec.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleRec(rec)}
                  className="text-slate-400 hover:text-emerald-400 shrink-0"
                  title={rec.completed ? 'Mark incomplete' : 'Mark completed'}
                >
                  {rec.completed ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <Circle className="w-6 h-6" />
                  )}
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{rec.description}</p>
              <div className="text-xs font-mono text-cyan-300">Goal: {rec.weeklyGoal}</div>

              {rec.recommendedProblemIds?.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <div className="text-[11px] text-slate-400 font-semibold">Recommended Problems:</div>
                  <div className="flex flex-wrap gap-2">
                    {rec.recommendedProblemIds.map((p) => (
                      <Link
                        key={p._id}
                        to={`/practice/${p.slug}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#131522] border border-slate-700 hover:border-violet-500 text-xs text-slate-200"
                      >
                        {p.title} <DifficultyBadge difficulty={p.difficulty} />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

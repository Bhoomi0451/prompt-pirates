import { Link } from 'react-router-dom';
import { Swords, Cpu, Code2, Trophy, Zap, ShieldCheck, ArrowRight, Terminal } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const FEATURES = [
  {
    icon: Swords,
    title: 'Real-Time 1v1 Coding Battles',
    description:
      'Compete head-to-head against another developer on the same algorithmic challenge under a strict countdown timer.',
    badge: 'Phase 2 Arena',
    accent: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  },
  {
    icon: Code2,
    title: 'Curated DSA Question Bank',
    description:
      'Master 13 core data structures and algorithms topics with multi-language starter code, constraints, and hidden test cases.',
    badge: 'Live Now',
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  },
  {
    icon: Cpu,
    title: 'AI Technical Interview',
    description:
      'Defend your submitted code in an AI-powered follow-up interview that probes time complexity, edge cases, and design.',
    badge: 'Phase 3 AI',
    accent: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  },
  {
    icon: Trophy,
    title: 'ELO Rating & Global Leaderboard',
    description:
      'Track your battle wins, practice scores, and climb the global rankings as you sharpen your problem-solving speed.',
    badge: 'Live Now',
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create Your Commander Profile',
    desc: 'Sign up, pick your preferred languages (JavaScript, Python, C++, Java), and calibrate your skills.',
  },
  {
    step: '02',
    title: 'Train in Practice Mode',
    desc: 'Solve DSA problems in the embedded Monaco Editor with instant test-case evaluation and execution metrics.',
  },
  {
    step: '03',
    title: 'Enter 1v1 Coding Battles',
    desc: 'Match against an opponent on the same problem, race the clock, and submit your cleanest optimal solution.',
  },
  {
    step: '04',
    title: 'AI Interview & Scorecard',
    desc: 'Receive a detailed breakdown of correctness, complexity, and interview defense to level up your rating.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative overflow-hidden">
      {/* Background Glows */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-violet-600/20 blur-[140px] rounded-full" />
      <div className="pointer-events-none absolute top-72 -right-32 w-[500px] h-[400px] bg-cyan-500/15 blur-[140px] rounded-full" />

      {/* Hero Section */}
      <section className="relative bg-grid-pattern border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs font-medium">
                <Zap className="w-3.5 h-3.5 text-cyan-400" />
                <span>AI-Powered Competitive Coding Battle Arena</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.1]">
                Outcode. Outthink.{' '}
                <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
                  Command the Arena.
                </span>
              </h1>

              <p className="text-lg text-slate-300 max-w-2xl leading-relaxed">
                <strong className="text-white">Code Armada</strong> is a competitive programming platform built for
                developers preparing for top technical interviews. Practice curated DSA challenges, battle peers 1v1
                in real time, and defend your code in AI-driven technical interviews.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                {isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white shadow-glow transition-all"
                  >
                    Go to Dashboard <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white shadow-glow transition-all"
                    >
                      Start Competing Free <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold bg-[#141624] border border-slate-700 hover:border-violet-500/50 text-slate-200 transition-all"
                    >
                      Sign In
                    </Link>
                  </>
                )}
                <Link
                  to="/problems"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  Explore Question Bank →
                </Link>
              </div>
            </div>

            {/* Arena Terminal Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#0e101a] border border-violet-500/25 shadow-glow overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80 bg-[#131524]">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                    <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                    <span className="ml-2 text-xs font-mono text-slate-400">two-sum.js — Practice Arena</span>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    Accepted
                  </span>
                </div>
                <pre className="p-5 text-xs sm:text-sm font-mono text-slate-300 overflow-x-auto leading-relaxed">
                  <code>{`function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) {
      return [seen.get(need), i];
    }
    seen.set(nums[i], i);
  }
}`}</code>
                </pre>
                <div className="px-5 py-3.5 border-t border-slate-800/80 bg-[#111320] flex items-center justify-between text-xs font-mono">
                  <span className="text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> 5/5 Test Cases Passed
                  </span>
                  <span className="text-cyan-400">Runtime: 0.42 ms</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Built for Serious Competitive Programmers
          </h2>
          <p className="text-slate-400 mt-3">
            Everything you need to sharpen algorithmic thinking, benchmark execution speed, and prepare for high-stakes
            engineering interviews.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl bg-[#121421] border border-slate-800/80 hover:border-violet-500/40 p-6 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-2.5 rounded-xl border ${feat.accent}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {feat.badge}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white mb-2">{feat.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{feat.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-800/70 bg-[#0b0d15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-cyan-400">Platform Workflow</p>
              <h2 className="font-display text-3xl font-bold text-white mt-1">How Code Armada Works</h2>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 text-sm font-semibold text-violet-400 hover:text-violet-300"
            >
              <Terminal className="w-4 h-4" /> Launch Your First Session →
            </Link>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((item) => (
              <div key={item.step} className="rounded-2xl bg-[#131524] border border-slate-800/80 p-6">
                <span className="font-mono text-2xl font-bold bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
                  {item.step}
                </span>
                <h3 className="font-display text-lg font-semibold text-white mt-3 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} Code Armada — AI-Powered Coding Battle Arena</span>
          <span className="font-mono text-slate-400">Phase 1: Core Platform & Practice Arena</span>
        </div>
      </footer>
    </div>
  );
}

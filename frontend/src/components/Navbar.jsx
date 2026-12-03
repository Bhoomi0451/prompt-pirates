import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Swords, Code2, Trophy, LayoutDashboard, User, LogOut, Menu, X, Terminal, History, Settings, Sparkles, Brain } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-violet-500/15 text-violet-300 border border-violet-500/30'
        : 'text-slate-300 hover:text-white hover:bg-white/5'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#08090e]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center shadow-glow group-hover:scale-105 transition-transform">
            <Swords className="w-5 h-5 text-white" />
          </div>
          <div className="leading-tight">
            <span className="font-display font-bold text-lg tracking-tight bg-gradient-to-r from-white via-violet-200 to-cyan-300 bg-clip-text text-transparent">
              CODE ARMADA
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5">
          {isAuthenticated && (
            <NavLink to="/dashboard" className={navLinkClass}>
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </NavLink>
          )}
          {isAuthenticated && (
            <NavLink to="/battle" className={navLinkClass}>
              <Swords className="w-4 h-4" />
              Battle Arena
            </NavLink>
          )}
          <NavLink to="/problems" className={navLinkClass}>
            <Code2 className="w-4 h-4" />
            Question Bank
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/practice" className={navLinkClass}>
              <Terminal className="w-4 h-4" />
              Practice
            </NavLink>
          )}
          <NavLink to="/leaderboard" className={navLinkClass}>
            <Trophy className="w-4 h-4" />
            Leaderboard
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/history" className={navLinkClass}>
                <History className="w-4 h-4" />
                History
              </NavLink>
              <NavLink to="/code-review" className={navLinkClass}>
                <Sparkles className="w-4 h-4" />
                AI Reviewer
              </NavLink>
              <NavLink to="/skills" className={navLinkClass}>
                <Brain className="w-4 h-4" />
                Skill Analysis
              </NavLink>
            </>
          )}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#131522] border border-slate-800 hover:border-violet-500/40 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                  {user?.profileImage ? (
                    <img src={user.profileImage} alt={user.username} className="w-full h-full object-cover" />
                  ) : (
                    user?.username?.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="text-left">
                  <p className="text-xs font-semibold text-slate-200 leading-none">{user?.username}</p>
                  <p className="text-[11px] text-cyan-400 font-mono mt-0.5">{user?.rating ?? 1200} ELO</p>
                </div>
              </Link>
              <Link
                to="/settings"
                title="Settings"
                className="p-2 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white shadow-glow transition-all"
              >
                Join Arena
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden p-2 rounded-lg text-slate-300 hover:bg-white/5"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800/80 bg-[#0c0e17] px-4 py-3 space-y-1.5">
          {isAuthenticated && (
            <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </NavLink>
          )}
          {isAuthenticated && (
            <NavLink to="/battle" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <Swords className="w-4 h-4" /> Battle Arena
            </NavLink>
          )}
          <NavLink to="/problems" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <Code2 className="w-4 h-4" /> Question Bank
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/practice" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <Terminal className="w-4 h-4" /> Practice
            </NavLink>
          )}
          <NavLink to="/leaderboard" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <Trophy className="w-4 h-4" /> Leaderboard
          </NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/history" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <History className="w-4 h-4" /> Battle History
              </NavLink>
              <NavLink to="/code-review" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <Sparkles className="w-4 h-4" /> AI Code Reviewer
              </NavLink>
              <NavLink to="/skills" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <Brain className="w-4 h-4" /> My Skill Analysis
              </NavLink>
              <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <User className="w-4 h-4" /> Profile ({user?.username})
              </NavLink>
              <NavLink to="/settings" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <Settings className="w-4 h-4" /> Settings
              </NavLink>
              <Link
                to="/settings"
                title="Settings"
                className="p-2 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </Link>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </>
          ) : (
            <div className="pt-2 flex gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-3 py-2 rounded-lg border border-slate-700 text-sm font-medium text-slate-200"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-3 py-2 rounded-lg bg-violet-600 text-sm font-semibold text-white"
              >
                Join Arena
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

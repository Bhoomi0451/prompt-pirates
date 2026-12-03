import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Swords, User, Mail, Lock, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage, LANGUAGE_LABELS } from '../utils/formatters';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    preferredLanguages: ['javascript'],
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleLanguage = (lang) => {
    setForm((prev) => {
      const exists = prev.preferredLanguages.includes(lang);
      if (exists && prev.preferredLanguages.length === 1) return prev;
      return {
        ...prev,
        preferredLanguages: exists
          ? prev.preferredLanguages.filter((l) => l !== lang)
          : [...prev.preferredLanguages, lang],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-grid-pattern">
      <div className="w-full max-w-md rounded-2xl bg-[#121421] border border-violet-500/25 shadow-glow p-8">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center shadow-glow mb-4">
            <Swords className="w-6 h-6 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Create Your Arena Account</h1>
          <p className="text-sm text-slate-400 mt-1">Start with a 1200 ELO rating and track every submission</p>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Username</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                minLength={3}
                maxLength={24}
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="byte_knight"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white placeholder-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="commander@codearmada.dev"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white placeholder-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Password (min 6 chars)</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white placeholder-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">Preferred Languages</label>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(LANGUAGE_LABELS).map(([key, label]) => {
                const selected = form.preferredLanguages.includes(key);
                return (
                  <button
                    type="button"
                    key={key}
                    onClick={() => toggleLanguage(key)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border text-left transition-all ${
                      selected
                        ? 'bg-violet-500/20 border-violet-500 text-violet-200'
                        : 'bg-[#0b0d16] border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-60 text-white shadow-glow transition-all mt-2"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <p className="text-center text-sm text-slate-400 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-violet-400 hover:text-violet-300 font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Settings, Lock, CheckCircle2, AlertCircle, User, Shield } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { userService } from '../services/userService';
import { extractErrorMessage } from '../utils/formatters';

export default function SettingsPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });

    if (form.newPassword !== form.confirmPassword) {
      setStatus({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    setSaving(true);
    try {
      const res = await userService.updatePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setStatus({ type: 'success', message: res.message });
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setStatus({ type: 'error', message: extractErrorMessage(err, 'Unable to update password') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white flex items-center gap-3">
          <Settings className="w-7 h-7 text-cyan-400" />
          Account Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">Manage your security credentials and platform preferences.</p>
      </div>

      {/* Account Overview */}
      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-violet-500/15 text-violet-400">
            <User className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">{user?.username}</p>
            <p className="text-xs text-slate-400">{user?.email} • Role: {user?.role}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/profile"
            className="px-4 py-2 rounded-xl bg-[#0b0d16] border border-slate-700 hover:border-violet-500 text-xs font-medium text-slate-200"
          >
            Edit Profile & Skills
          </Link>
          {user?.role === 'admin' && (
            <Link
              to="/admin/problems"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600/20 border border-cyan-500/40 text-cyan-300 text-xs font-semibold"
            >
              <Shield className="w-3.5 h-3.5" /> Admin Question Bank
            </Link>
          )}
        </div>
      </div>

      {/* Change Password */}
      <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-6 sm:p-8 space-y-5">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <Lock className="w-4 h-4 text-violet-400" /> Update Password
        </h2>

        {status.message && (
          <div
            className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-sm ${
              status.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {status.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Current Password</label>
            <input
              type="password"
              required
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-60 text-white text-sm shadow-glow"
          >
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}

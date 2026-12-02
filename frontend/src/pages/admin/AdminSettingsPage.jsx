import { useEffect, useState } from 'react';
import { Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage } from '../../utils/formatters';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminSettingsPage() {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    adminService
      .getSettings()
      .then((res) => setForm(res.settings))
      .catch((err) => setFeedback({ type: 'error', message: extractErrorMessage(err) }))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await adminService.updateSettings(form);
      setForm(res.settings);
      setFeedback({ type: 'success', message: 'Platform settings saved to MongoDB.' });
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) return <LoadingSpinner label="Loading platform settings..." />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Platform Settings</h1>
        <p className="text-xs text-slate-400">Configure battle rules, ELO K-factor, scoring weights, and anti-cheat thresholds.</p>
      </div>

      {feedback.message && (
        <div className={`flex items-center gap-2 p-3 rounded-xl border text-xs ${feedback.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.message}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="rounded-2xl bg-[#131522] border border-slate-800/80 p-6 space-y-4 text-xs">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-300 mb-1">Default Battle Duration (seconds)</label>
            <input type="number" value={form.defaultBattleDuration} onChange={(e) => setForm({ ...form, defaultBattleDuration: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">Max Tab-Switch Violations</label>
            <input type="number" value={form.maxTabViolations} onChange={(e) => setForm({ ...form, maxTabViolations: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">Coding Score Weight</label>
            <input type="number" value={form.codingScoreWeight} onChange={(e) => setForm({ ...form, codingScoreWeight: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">Interview Score Weight</label>
            <input type="number" value={form.interviewScoreWeight} onChange={(e) => setForm({ ...form, interviewScoreWeight: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">ELO K-Factor</label>
            <input type="number" value={form.eloKFactor} onChange={(e) => setForm({ ...form, eloKFactor: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">ELO Forfeit Policy</label>
            <select value={form.eloForfeitPolicy} onChange={(e) => setForm({ ...form, eloForfeitPolicy: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white">
              <option value="standard">Standard (ELO loss/gain)</option>
              <option value="penalty">Fixed Penalty (-K)</option>
              <option value="no_change">No ELO Change</option>
            </select>
          </div>
        </div>

        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold">
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}

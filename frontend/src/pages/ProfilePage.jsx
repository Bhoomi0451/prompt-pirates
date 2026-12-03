import { useState, useEffect } from 'react';
import { Save, Trophy, Swords, CheckCircle2, AlertCircle, Plus, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { userService } from '../services/userService';
import { LANGUAGE_LABELS, extractErrorMessage } from '../utils/formatters';
import TierBadge from '../components/TierBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [form, setForm] = useState({
    username: '',
    profileImage: '',
    bio: '',
    preferredLanguages: ['javascript'],
    skills: [],
  });
  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const data = await userService.getProfile();
        if (active && data.user) {
          setForm({
            username: data.user.username || '',
            profileImage: data.user.profileImage || '',
            bio: data.user.bio || '',
            preferredLanguages: data.user.preferredLanguages || ['javascript'],
            skills: data.user.skills || [],
          });
        }
      } catch (err) {
        if (active) setFeedback({ type: 'error', message: extractErrorMessage(err) });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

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

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed || form.skills.includes(trimmed) || form.skills.length >= 20) return;
    setForm((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    setSkillInput('');
  };

  const removeSkill = (skill) => {
    setForm((prev) => ({ ...prev, skills: prev.skills.filter((s) => s !== skill) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });
    setSaving(true);
    try {
      const data = await userService.updateProfile(form);
      updateUserState(data.user);
      setFeedback({ type: 'success', message: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err, 'Failed to update profile') });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading profile..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="grid md:grid-cols-12 gap-6">
        {/* Left Summary Card */}
        <div className="md:col-span-4 space-y-5">
          <div className="rounded-2xl bg-[#131522] border border-slate-800/80 p-6 text-center">
            <div className="w-24 h-24 mx-auto rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center text-2xl font-bold text-white overflow-hidden shadow-glow mb-4">
              {form.profileImage ? (
                <img src={form.profileImage} alt={form.username} className="w-full h-full object-cover" />
              ) : (
                form.username?.slice(0, 2).toUpperCase()
              )}
            </div>
            <h2 className="font-display text-xl font-bold text-white">{user?.username}</h2>
            <p className="text-xs text-slate-400 mt-0.5 mb-2">{user?.email}</p>
            <TierBadge rating={user?.rating ?? 1000} />

            <div className="mt-5 pt-5 border-t border-slate-800 grid grid-cols-2 gap-3 text-left">
              <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800/80">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Trophy className="w-3.5 h-3.5 text-cyan-400" /> Rating
                </div>
                <p className="font-mono text-lg font-bold text-white mt-1">{user?.rating ?? 1200}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0b0d16] border border-slate-800/80">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Swords className="w-3.5 h-3.5 text-violet-400" /> Battles
                </div>
                <p className="font-mono text-lg font-bold text-white mt-1">{user?.totalBattles ?? 0}</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                Wins: {user?.wins ?? 0}
              </div>
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                Losses: {user?.losses ?? 0}
              </div>
            </div>
          </div>
        </div>

        {/* Right Edit Form */}
        <div className="md:col-span-8 rounded-2xl bg-[#131522] border border-slate-800/80 p-6 sm:p-8">
          <h1 className="font-display text-xl font-bold text-white mb-1">Commander Profile</h1>
          <p className="text-xs text-slate-400 mb-6">
            Customize your public identity, bio, preferred languages, and technical skills.
          </p>

          {feedback.message && (
            <div
              className={`mb-5 flex items-center gap-2.5 p-3.5 rounded-xl border text-sm ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Username</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Profile Image URL</label>
                <input
                  type="url"
                  value={form.profileImage}
                  onChange={(e) => setForm({ ...form, profileImage: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white placeholder-slate-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Bio</label>
              <textarea
                rows={3}
                maxLength={300}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Tell the arena about your algorithmic strengths and goals..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white placeholder-slate-500"
              />
              <p className="text-[11px] text-slate-500 text-right mt-1">{form.bio.length}/300</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">Programming Languages</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.entries(LANGUAGE_LABELS).map(([key, label]) => {
                  const selected = form.preferredLanguages.includes(key);
                  return (
                    <button
                      type="button"
                      key={key}
                      onClick={() => toggleLanguage(key)}
                      className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                        selected
                          ? 'bg-violet-500/20 border-violet-500 text-violet-200'
                          : 'bg-[#0b0d16] border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {label.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">Skills & Tags</label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="e.g. Dynamic Programming, Graphs, System Design"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 focus:border-violet-500 focus:outline-none text-sm text-white placeholder-slate-500"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium inline-flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {form.skills.length === 0 ? (
                  <span className="text-xs text-slate-500">No skills added yet.</span>
                ) : (
                  form.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-cyan-500/10 border border-cyan-500/30 text-cyan-300"
                    >
                      {skill}
                      <button type="button" onClick={() => removeSkill(skill)} className="hover:text-white">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-60 text-white shadow-glow transition-all"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

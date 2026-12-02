import { useEffect, useState } from 'react';
import { Plus, Trash2, Edit3, Shield, AlertCircle, CheckCircle2 } from 'lucide-react';
import { problemService } from '../services/problemService';
import { TOPICS, extractErrorMessage } from '../utils/formatters';
import { useAuth } from '../hooks/useAuth';
import DifficultyBadge from '../components/DifficultyBadge';
import LoadingSpinner from '../components/LoadingSpinner';

const EMPTY_FORM = {
  title: '',
  difficulty: 'Easy',
  topic: 'Arrays',
  functionName: 'solve',
  description: '',
  constraintsText: '1 <= nums.length <= 10^4',
  visibleInput: '[[1,2,3]]',
  visibleOutput: '6',
  hiddenInput: '[[4,5]]',
  hiddenOutput: '9',
  jsStarter: 'function solve(nums) {\n  // Write your solution here\n}',
};

export default function AdminProblemsPage() {
  const { user } = useAuth();
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadProblems = async () => {
    setLoading(true);
    try {
      const data = await problemService.getProblems({ limit: 100 });
      setProblems(data.problems || []);
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProblems();
  }, []);

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Forbidden: Admin role is required to manage Question Bank problems.
        </div>
      </div>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });
    const payload = {
      title: form.title,
      difficulty: form.difficulty,
      topic: form.topic,
      functionName: form.functionName,
      description: form.description,
      constraints: form.constraintsText.split('\n').map((s) => s.trim()).filter(Boolean),
      visibleTestCases: [{ input: form.visibleInput, expectedOutput: form.visibleOutput, displayInput: form.visibleInput }],
      hiddenTestCases: [{ input: form.hiddenInput, expectedOutput: form.hiddenOutput }],
      starterCode: { javascript: form.jsStarter },
    };

    try {
      if (editingId) {
        await problemService.updateProblem(editingId, payload);
        setFeedback({ type: 'success', message: 'Problem updated successfully.' });
      } else {
        await problemService.createProblem(payload);
        setFeedback({ type: 'success', message: 'Problem created successfully.' });
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
      loadProblems();
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err, 'Failed to save problem') });
    }
  };

  const handleEdit = async (id) => {
    try {
      const { problem } = await problemService.getProblemAdmin(id);
      setEditingId(problem._id);
      setForm({
        title: problem.title,
        difficulty: problem.difficulty,
        topic: problem.topic,
        functionName: problem.functionName,
        description: problem.description,
        constraintsText: (problem.constraints || []).join('\n'),
        visibleInput: problem.visibleTestCases?.[0]?.input || '[]',
        visibleOutput: problem.visibleTestCases?.[0]?.expectedOutput || 'null',
        hiddenInput: problem.hiddenTestCases?.[0]?.input || '[]',
        hiddenOutput: problem.hiddenTestCases?.[0]?.expectedOutput || 'null',
        jsStarter: problem.starterCode?.javascript || '',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const handleDelete = async (id) => {
    try {
      await problemService.deleteProblem(id);
      setFeedback({ type: 'success', message: 'Problem deleted.' });
      loadProblems();
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2.5">
        <Shield className="w-6 h-6 text-cyan-400" /> Admin Question Bank Manager
      </h1>

      {feedback.message && (
        <div
          className={`flex items-center gap-2 p-3.5 rounded-xl border text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-3"
        >
          <h2 className="font-semibold text-white text-sm">
            {editingId ? 'Edit Problem' : 'Create New DSA Problem'}
          </h2>
          <input
            required
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-white"
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-white"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <select
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-white"
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              required
              placeholder="functionName"
              value={form.functionName}
              onChange={(e) => setForm({ ...form, functionName: e.target.value })}
              className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs font-mono text-white"
            />
          </div>
          <textarea
            required
            rows={3}
            placeholder="Problem description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="Visible Input JSON"
              value={form.visibleInput}
              onChange={(e) => setForm({ ...form, visibleInput: e.target.value })}
              className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs font-mono text-white"
            />
            <input
              placeholder="Visible Output JSON"
              value={form.visibleOutput}
              onChange={(e) => setForm({ ...form, visibleOutput: e.target.value })}
              className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs font-mono text-white"
            />
            <input
              placeholder="Hidden Input JSON"
              value={form.hiddenInput}
              onChange={(e) => setForm({ ...form, hiddenInput: e.target.value })}
              className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs font-mono text-white"
            />
            <input
              placeholder="Hidden Output JSON"
              value={form.hiddenOutput}
              onChange={(e) => setForm({ ...form, hiddenOutput: e.target.value })}
              className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-xs font-mono text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'Update Problem' : 'Create Problem'}
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl bg-[#131522] border border-slate-800/80 overflow-hidden">
          {loading ? (
            <LoadingSpinner label="Loading problems..." />
          ) : (
            <div className="divide-y divide-slate-800/70 max-h-[520px] overflow-y-auto">
              {problems.map((p) => (
                <div key={p._id} className="p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">{p.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <DifficultyBadge difficulty={p.difficulty} />
                      <span className="text-xs text-slate-400">{p.topic}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(p._id)}
                      className="p-2 rounded-lg bg-[#0b0d16] border border-slate-800 text-slate-300 hover:text-cyan-400"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p._id)}
                      className="p-2 rounded-lg bg-[#0b0d16] border border-slate-800 text-slate-300 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

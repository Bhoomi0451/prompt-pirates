import { useEffect, useState } from 'react';
import { Plus, Trash2, Edit3, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { TOPICS, extractErrorMessage } from '../../utils/formatters';
import DifficultyBadge from '../../components/DifficultyBadge';
import LoadingSpinner from '../../components/LoadingSpinner';

const EMPTY_FORM = {
  title: '',
  difficulty: 'Easy',
  topic: 'Arrays',
  functionName: 'solve',
  description: '',
  constraintsText: '1 <= nums.length <= 10^4',
  tagsText: 'Array',
  timeLimit: 2000,
  memoryLimit: 256,
  visibleInput: '[[1,2,3]]',
  visibleOutput: '6',
  hiddenInput: '[[4,5]]',
  hiddenOutput: '9',
  jsStarter: 'function solve(nums) {\n  // Write your solution here\n}',
  isPublished: true,
};

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const res = await adminService.getQuestions();
      setQuestions(res.questions || []);
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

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
      tags: form.tagsText.split(',').map((s) => s.trim()).filter(Boolean),
      timeLimit: Number(form.timeLimit) || 2000,
      memoryLimit: Number(form.memoryLimit) || 256,
      visibleTestCases: [{ input: form.visibleInput, expectedOutput: form.visibleOutput, displayInput: form.visibleInput }],
      hiddenTestCases: [{ input: form.hiddenInput, expectedOutput: form.hiddenOutput }],
      starterCode: { javascript: form.jsStarter },
      isPublished: form.isPublished,
    };

    try {
      if (editingId) {
        await adminService.updateQuestion(editingId, payload);
        setFeedback({ type: 'success', message: 'Question updated.' });
      } else {
        await adminService.createQuestion(payload);
        setFeedback({ type: 'success', message: 'Question created.' });
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
      loadQuestions();
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const handleEdit = (q) => {
    setEditingId(q._id);
    setForm({
      title: q.title,
      difficulty: q.difficulty,
      topic: q.topic,
      functionName: q.functionName,
      description: q.description,
      constraintsText: (q.constraints || []).join('\n'),
      tagsText: (q.tags || []).join(', '),
      timeLimit: q.timeLimit || 2000,
      memoryLimit: q.memoryLimit || 256,
      visibleInput: q.visibleTestCases?.[0]?.input || '[]',
      visibleOutput: q.visibleTestCases?.[0]?.expectedOutput || 'null',
      hiddenInput: q.hiddenTestCases?.[0]?.input || '[]',
      hiddenOutput: q.hiddenTestCases?.[0]?.expectedOutput || 'null',
      jsStarter: q.starterCode?.javascript || '',
      isPublished: q.isPublished !== false,
    });
  };

  const handleTogglePublish = async (q) => {
    try {
      await adminService.togglePublish(q._id, !q.isPublished);
      loadQuestions();
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  const handleArchive = async (id) => {
    try {
      await adminService.deleteQuestion(id, false);
      setFeedback({ type: 'success', message: 'Question archived.' });
      loadQuestions();
    } catch (err) {
      setFeedback({ type: 'error', message: extractErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-white">Question Management</h1>

      {feedback.message && (
        <div
          className={`flex items-center gap-2 p-3 rounded-xl border text-xs ${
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
        <form onSubmit={handleSave} className="lg:col-span-5 rounded-2xl bg-[#131522] border border-slate-800/80 p-5 space-y-3 text-xs">
          <h2 className="font-semibold text-white text-sm">{editingId ? 'Edit DSA Question' : 'Add DSA Question'}</h2>
          <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
          <div className="grid grid-cols-3 gap-2">
            <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white">
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <select value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white">
              {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input required placeholder="functionName" value={form.functionName} onChange={(e) => setForm({ ...form, functionName: e.target.value })} className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 font-mono text-white" />
          </div>
          <textarea required rows={3} placeholder="Description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
          <div className="grid grid-cols-2 gap-2">
            <input placeholder="Tags (comma-separated)" value={form.tagsText} onChange={(e) => setForm({ ...form, tagsText: e.target.value })} className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
            <div className="grid grid-cols-2 gap-1">
              <input type="number" placeholder="Time ms" value={form.timeLimit} onChange={(e) => setForm({ ...form, timeLimit: e.target.value })} className="px-2 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
              <input type="number" placeholder="Mem MB" value={form.memoryLimit} onChange={(e) => setForm({ ...form, memoryLimit: e.target.value })} className="px-2 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono">
            <input placeholder="Visible Input JSON" value={form.visibleInput} onChange={(e) => setForm({ ...form, visibleInput: e.target.value })} className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
            <input placeholder="Visible Output JSON" value={form.visibleOutput} onChange={(e) => setForm({ ...form, visibleOutput: e.target.value })} className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
            <input placeholder="Hidden Input JSON" value={form.hiddenInput} onChange={(e) => setForm({ ...form, hiddenInput: e.target.value })} className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
            <input placeholder="Hidden Output JSON" value={form.hiddenOutput} onChange={(e) => setForm({ ...form, hiddenOutput: e.target.value })} className="px-2.5 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 text-white" />
          </div>
          <textarea rows={2} placeholder="JS Starter Code" value={form.jsStarter} onChange={(e) => setForm({ ...form, jsStarter: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#0b0d16] border border-slate-800 font-mono text-white" />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold">
              <Plus className="w-4 h-4" /> {editingId ? 'Update Question' : 'Publish Question'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }} className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 rounded-2xl bg-[#131522] border border-slate-800/80 overflow-hidden">
          {loading ? (
            <LoadingSpinner label="Loading questions..." />
          ) : (
            <div className="divide-y divide-slate-800/70 max-h-[600px] overflow-y-auto">
              {questions.map((q) => (
                <div key={q._id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-white">{q.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <DifficultyBadge difficulty={q.difficulty} />
                      <span className="text-slate-400">{q.topic}</span>
                      <span className={`font-mono ${q.isPublished ? 'text-emerald-400' : 'text-amber-300'}`}>
                        {q.isPublished ? 'Published' : 'Unpublished'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => handleTogglePublish(q)} title="Toggle publish" className="p-2 rounded-lg bg-[#0b0d16] border border-slate-800 text-slate-300 hover:text-cyan-400">
                      {q.isPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button type="button" onClick={() => handleEdit(q)} title="Edit" className="p-2 rounded-lg bg-[#0b0d16] border border-slate-800 text-slate-300 hover:text-violet-400">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => handleArchive(q._id)} title="Archive" className="p-2 rounded-lg bg-[#0b0d16] border border-slate-800 text-slate-300 hover:text-rose-400">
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

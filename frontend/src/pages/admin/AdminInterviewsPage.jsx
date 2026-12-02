import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminService
      .getInterviews()
      .then((res) => setInterviews(res.interviews || []))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading AI interview reports..." />;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-white">AI Interview Reports</h1>
      {error && <div className="p-3 rounded-xl bg-rose-500/10 text-rose-300 text-xs">{error}</div>}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-[#131522] border border-slate-800/80 divide-y divide-slate-800/60 max-h-[600px] overflow-y-auto">
          {interviews.map((iv) => (
            <div
              key={iv._id}
              onClick={() => setSelected(iv)}
              className={`p-4 cursor-pointer text-xs ${selected?._id === iv._id ? 'bg-violet-500/15' : 'hover:bg-white/[0.02]'}`}
            >
              <div className="flex justify-between font-semibold text-white">
                <span>{iv.userId?.username} — {iv.problemId?.title}</span>
                <span className="font-mono text-cyan-400">{iv.totalInterviewScore}/40</span>
              </div>
              <div className="text-slate-400 font-mono mt-1">
                Status: {iv.status} • {formatDate(iv.createdAt)}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-[#131522] border border-slate-800/80 p-5 text-xs space-y-3">
          {!selected ? (
            <p className="text-slate-400">Select an AI interview report to inspect questions, answers, and AI feedback.</p>
          ) : (
            <>
              <h2 className="font-display text-base font-bold text-white">
                {selected.userId?.username} ({selected.totalInterviewScore}/40)
              </h2>
              <div className="space-y-3 max-h-[520px] overflow-y-auto">
                {(selected.generatedQuestions || []).map((q, idx) => {
                  const ans = (selected.submittedAnswers || []).find((a) => a.questionId === q.questionId);
                  const ev = (selected.individualEvaluations || []).find((e) => e.questionId === q.questionId);
                  return (
                    <div key={q.questionId} className="p-3.5 rounded-xl bg-[#0b0d16] border border-slate-800 space-y-1.5">
                      <div className="flex justify-between font-mono text-violet-300">
                        <span>Q{idx + 1}: {q.category}</span>
                        {ev && <span className="text-emerald-400">{ev.score}/10 ({ev.correctness})</span>}
                      </div>
                      <p className="text-white font-medium">{q.questionText}</p>
                      <p className="text-slate-300"><strong>Answer:</strong> {ans?.answerText || '—'}</p>
                      {ev?.explanation && <p className="text-cyan-300"><strong>Feedback:</strong> {ev.explanation}</p>}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

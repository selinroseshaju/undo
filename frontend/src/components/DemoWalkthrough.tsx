import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, CheckCircle2, ArrowRight, X, PlayCircle } from 'lucide-react';
import { api } from '../api/client';

export const DemoWalkthrough: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const [steps, setSteps] = useState<any[]>([]);
  const [completed, setCompleted] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('undo_demo_steps_done') || '[]');
    } catch {
      return [];
    }
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (open && steps.length === 0) {
      api.getDemoProfiles().then((res) => setSteps(res.walkthrough_steps || [])).catch(() => {});
    }
  }, [open, steps.length]);

  const toggleDone = (stepNum: number) => {
    const next = completed.includes(stepNum) ? completed.filter((s) => s !== stepNum) : [...completed, stepNum];
    setCompleted(next);
    localStorage.setItem('undo_demo_steps_done', JSON.stringify(next));
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white p-6 shadow-2xl dark:bg-[#121f1b]">
        <div className="flex items-center justify-between border-b border-gray-200 pb-4 dark:border-emerald-800/30">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">10-Step Hackathon Demo Guide</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {completed.length}/10 steps explored
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-emerald-900/40"
            aria-label="Close walkthrough"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {steps.map((s) => {
            const isDone = completed.includes(s.step);
            return (
              <div
                key={s.step}
                className={`rounded-xl border p-3.5 transition ${
                  isDone
                    ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-700/50 dark:bg-emerald-950/40'
                    : 'border-gray-200 bg-gray-50/60 dark:border-emerald-800/30 dark:bg-[#0e1915]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => toggleDone(s.step)}
                    className="flex items-start gap-2.5 text-left"
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        isDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-300 dark:text-gray-600'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">STEP {s.step}</div>
                      <div className="text-sm font-semibold text-gray-900 dark:text-white">{s.title}</div>
                      <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">{s.hint}</p>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      navigate(s.route);
                      onClose();
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-800 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-600"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    Go
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Clock, CheckCircle2, PauseCircle, PlayCircle, RefreshCw, SkipForward, Sparkles } from 'lucide-react';
import { api } from '../api/client';

export const DailyRoutinePage: React.FC = () => {
  const [routine, setRoutine] = useState<any | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [rescheduleItem, setRescheduleItem] = useState<any | null>(null);
  const [newTime, setNewTime] = useState('17:00');

  const loadRoutine = () => {
    api.getTodayRoutine().then(setRoutine).catch(() => {});
  };

  useEffect(() => {
    loadRoutine();
  }, []);

  const act = async (itemId: number, action: string, extra: Record<string, any> = {}) => {
    setFeedbackMsg('');
    const res = await api.actOnRoutineItem(itemId, { action, ...extra });
    setFeedbackMsg(res.message || 'Routine updated.');
    setRescheduleItem(null);
    loadRoutine();
  };

  const togglePause = async () => {
    const firstId = routine?.items?.[0]?.id || 0;
    await act(firstId, routine?.routine_paused ? 'resume' : 'pause');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
            <Clock className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
            My Daily Health Routine
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Built around your wake time, meals, work schedule, and medical limits. Skip or swap anytime without guilt.
          </p>
        </div>

        <div className="flex gap-2">
          <button onClick={togglePause} className="undo-btn-secondary py-2 text-xs">
            {routine?.routine_paused ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
            {routine?.routine_paused ? 'Resume Routine' : 'Pause Routine'}
          </button>
          <button
            onClick={async () => {
              await api.rebuildRoutine();
              loadRoutine();
              setFeedbackMsg('Schedule rebuilt around your latest profile preferences.');
            }}
            className="undo-btn-primary py-2 text-xs"
          >
            <RefreshCw className="h-4 w-4" /> Rebuild Plan
          </button>
        </div>
      </div>

      {routine?.routine_paused && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-600/40 dark:bg-amber-950/30 dark:text-amber-100">
          Your routine is gently paused. Take the rest you need and click <strong>Resume Routine</strong> whenever you feel ready.
        </div>
      )}

      {feedbackMsg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100">
          {feedbackMsg}
        </div>
      )}

      {/* Timeline */}
      <div className="undo-card divide-y divide-gray-100 dark:divide-emerald-800/30">
        {(routine?.items || []).map((item: any) => (
          <div key={item.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-emerald-100 px-3 py-2 text-center text-xs font-extrabold text-emerald-950 dark:bg-emerald-900/50 dark:text-emerald-100">
                {item.time_slot}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-gray-900 dark:text-white">{item.title}</span>
                  <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase text-gray-600 dark:bg-[#0e1915] dark:text-gray-300">
                    {item.item_type} • {item.duration_minutes} min
                  </span>
                  {item.status === 'completed' && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">Completed</span>
                  )}
                  {item.status === 'skipped' && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">Skipped gently</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{item.description}</p>
                {item.status === 'skipped' && item.alternative_offered && (
                  <p className="mt-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    {item.alternative_offered}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {item.status !== 'completed' && (
                <button
                  onClick={() => act(item.id, 'complete')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-600"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                </button>
              )}
              <button
                onClick={() => {
                  setRescheduleItem(item);
                  setNewTime(item.time_slot);
                }}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold hover:bg-gray-50 dark:border-emerald-800/40 dark:hover:bg-emerald-950/40"
              >
                Change Time
              </button>
              {item.item_type === 'exercise' && (
                <button
                  onClick={() => act(item.id, 'alternative')}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-700/20 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-200"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Easier Option
                </button>
              )}
              {item.status === 'pending' && (
                <button
                  onClick={() => act(item.id, 'skip')}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 dark:border-emerald-800/40 dark:text-gray-300"
                >
                  <SkipForward className="h-3.5 w-3.5" /> Skip
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Reschedule modal */}
      {rescheduleItem && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="undo-card w-full max-w-sm p-6">
            <h3 className="text-base font-bold">Reschedule "{rescheduleItem.title}"</h3>
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="undo-input mt-4"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setRescheduleItem(null)} className="undo-btn-secondary py-2 text-xs">
                Cancel
              </button>
              <button
                onClick={() => act(rescheduleItem.id, 'reschedule', { time_slot: newTime })}
                className="undo-btn-primary py-2 text-xs"
              >
                Save Time
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Library, CheckCircle2, AlertTriangle, Ban } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const PREF_OPTIONS = [
  { val: 'enjoy', label: 'I enjoy this' },
  { val: 'can_do', label: 'I can do this' },
  { val: 'difficult', label: 'I find this difficult' },
  { val: 'cannot_do', label: 'I cannot do this' },
  { val: 'doctor_restricted', label: 'My doctor has restricted this' },
];

export const ExerciseLibraryPage: React.FC = () => {
  const { refreshProfile } = useAuth();
  const [exercises, setExercises] = useState<any[]>([]);
  const [toast, setToast] = useState('');

  const loadCatalog = () => {
    api.getExerciseCatalog().then((res) => setExercises(res.exercises || [])).catch(() => {});
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const handlePrefChange = async (ex: any, prefVal: string) => {
    setToast('');
    await api.setExercisePreference({
      exercise_id: ex.id,
      category: ex.category,
      preference: prefVal,
    });
    loadCatalog();
    await refreshProfile();
    setToast(`Updated '${ex.name}' → '${prefVal.replace(/_/g, ' ')}' and reassessed your daily schedule.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
          <Library className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
          Visual Exercise Library (12 Categories)
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Mark what you enjoy, find difficult, cannot do, or what your doctor restricted. UNDO never schedules restricted movements.
        </p>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100">
          {toast}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {exercises.map((ex) => {
          const isRestricted = ex.eligibility === 'restricted';
          const isCaution = ex.eligibility === 'caution';
          return (
            <div key={ex.id} className="undo-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-lg bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200">
                    {ex.category}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isRestricted
                        ? 'bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200'
                        : isCaution
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                        : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200'
                    }`}
                  >
                    {isRestricted ? <Ban className="h-3 w-3" /> : isCaution ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                    {ex.eligibility}
                  </span>
                </div>

                <h3 className="mt-2.5 text-base font-bold text-gray-900 dark:text-white">{ex.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-300">{ex.description}</p>
                <div className="mt-2 text-[11px] font-medium text-gray-500">
                  Intensity: {ex.intensity} • MET {ex.met}
                </div>

                {ex.eligibility_reasons?.length > 0 && (
                  <div className="mt-2 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-950 dark:bg-amber-950/30 dark:text-amber-200">
                    {ex.eligibility_reasons[0]}
                  </div>
                )}
              </div>

              <div className="mt-4 border-t border-gray-100 pt-3 dark:border-emerald-800/30">
                <label className="mb-1 block text-[11px] font-bold text-gray-500 uppercase">Your Preference / Limit</label>
                <select
                  value={ex.user_preference || 'can_do'}
                  onChange={(e) => handlePrefChange(ex, e.target.value)}
                  className="undo-input py-2 text-xs"
                >
                  {PREF_OPTIONS.map((opt) => (
                    <option key={opt.val} value={opt.val}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

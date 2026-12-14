import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, UserCheck, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SafetyBanner } from '../components/SafetyBanner';

export const ProfilePage: React.FC = () => {
  const { user, profile, refreshProfile } = useAuth();
  const [form, setForm] = useState<any>({});
  const [healthSummary, setHealthSummary] = useState<any | null>(null);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    api.getHealthSummary().then(setHealthSummary).catch(() => {});
  }, [user?.id]);

  useEffect(() => {
    if (profile) {
      setForm({
        ...profile,
        limitations_text: (profile.mobility_limitations || []).join(', '),
        allergies_text: (profile.allergies || []).join(', '),
      });
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    const finalSex = form.sex || 'prefer_not_to_say';
    const payload = {
      age: Number(form.age) || null,
      sex: finalSex,
      height_cm: Number(form.height_cm) || null,
      weight_kg: Number(form.weight_kg) || null,
      occupation: form.occupation,
      population_category: form.population_category,
      pregnancy_status: finalSex === 'female' ? form.pregnancy_status : 'not_pregnant',
      available_exercise_minutes: Number(form.available_exercise_minutes) || 20,
      preferred_workout_time: form.preferred_workout_time,
      can_walk_independently: Boolean(form.can_walk_independently),
      can_stand_few_minutes: Boolean(form.can_stand_few_minutes),
      can_sit_comfortably: Boolean(form.can_sit_comfortably),
      can_lift_arms: Boolean(form.can_lift_arms),
      can_bend_knees: Boolean(form.can_bend_knees),
      can_low_impact: Boolean(form.can_low_impact),
      pain_during_exercise: Boolean(form.pain_during_exercise),
      doctor_restricted_activity: Boolean(form.doctor_restricted_activity),
      doctor_instructions: form.doctor_instructions,
      mobility_limitations: (form.limitations_text || '').split(',').map((s: string) => s.trim()).filter(Boolean),
      allergies: (form.allergies_text || '').split(',').map((s: string) => s.trim()).filter(Boolean),
      change_reason: 'Updated Health Profile directly',
    };
    const res = await api.updateProfile(payload);
    await refreshProfile();
    const hs = await api.getHealthSummary();
    setHealthSummary(hs);
    setSavedMsg(
      res.reassessed
        ? 'Profile updated and daily health plan automatically reassessed!'
        : 'Profile saved.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#111315] dark:text-white">
            <UserCheck className="h-6 w-6 text-[#3b9ae8]" />
            Health Status & Profile — {user?.full_name}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Automatically updates from your completed daily workouts and meals, and drives AI workout & food upgrades.
          </p>
        </div>
        {profile?.bmi && (
          <div className="rounded-full bg-[#eaf3fc] px-4 py-2 text-xs font-bold text-[#1d5e99] dark:bg-sky-950 dark:text-sky-200">
            Reference BMI: {profile.bmi}
          </div>
        )}
      </div>

      {/* Auto-Updated Health Summary Card */}
      {healthSummary && (
        <div className="undo-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111315] dark:text-white">
              <Sparkles className="h-4 w-4 text-[#8ca91e]" />
              Live Health Part (Auto-Updated After Every Workout & Meal)
            </div>
            <span className="rounded-full bg-[#f1f6dc] px-3.5 py-1 text-xs font-bold text-[#5e730d]">
              Readiness: {healthSummary.readiness_score}/100 • {healthSummary.status_label}
            </span>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-[#f6f9fc] p-4 text-xs dark:bg-[#1b2530]">
              <div className="text-slate-500">Completed Today</div>
              <div className="mt-1 text-lg font-extrabold text-[#111315] dark:text-white">
                {healthSummary.completed_workout_minutes} / {healthSummary.planned_workout_minutes} min
              </div>
              <div className="mt-1 text-slate-500">
                Foods logged: {healthSummary.food_counts.green} Green • {healthSummary.food_counts.yellow} Caution
              </div>
            </div>

            <div className="rounded-2xl bg-[#f6f9fc] p-4 text-xs dark:bg-[#1b2530]">
              <div className="font-bold text-[#3b9ae8]">AI Upgraded Next Workout</div>
              <div className="mt-1 font-bold text-[#111315] dark:text-white">
                {healthSummary.upgraded_workout?.blocks?.[0]?.name || 'Gentle Mobility'} ({healthSummary.upgraded_workout?.total_minutes || 20} min)
              </div>
              <div className="mt-1 text-slate-500">{healthSummary.upgraded_workout?.upgrade_note}</div>
            </div>

            <div className="rounded-2xl bg-[#f6f9fc] p-4 text-xs dark:bg-[#1b2530]">
              <div className="font-bold text-[#8ca91e]">AI Upgraded Pantry Food Plan</div>
              <div className="mt-1 font-bold text-[#111315] dark:text-white">
                {healthSummary.upgraded_diet?.meals?.[0]?.suggestion}
              </div>
              <div className="mt-1 text-slate-500">
                Using: {(healthSummary.pantry_commodities || []).slice(0, 4).join(', ')}
              </div>
            </div>
          </div>
        </div>
      )}

      <SafetyBanner safetyContext={profile?.safety_context} />

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-medium text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100">
          <CheckCircle2 className="h-4 w-4" /> {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="undo-card space-y-6 p-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Gender</label>
            <select
              value={form.sex || 'prefer_not_to_say'}
              onChange={(e) =>
                setForm({
                  ...form,
                  sex: e.target.value,
                  pregnancy_status: e.target.value === 'female' ? form.pregnancy_status : 'not_pregnant',
                })
              }
              className="undo-input"
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="prefer_not_to_say">Other / Prefer not to say</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Age</label>
            <input type="number" value={form.age ?? ''} onChange={(e) => setForm({ ...form, age: e.target.value })} className="undo-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Height (cm)</label>
            <input type="number" value={form.height_cm ?? ''} onChange={(e) => setForm({ ...form, height_cm: e.target.value })} className="undo-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Weight (kg)</label>
            <input type="number" value={form.weight_kg ?? ''} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} className="undo-input" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Category</label>
            <select
              value={form.population_category || 'office_worker'}
              onChange={(e) => setForm({ ...form, population_category: e.target.value })}
              className="undo-input"
            >
              <option value="elderly">Elderly</option>
              <option value="office_worker">Office Worker</option>
              <option value="homemaker">Homemaker</option>
              <option value="college_student">College Student / Young Adult</option>
              <option value="pregnant">Pregnant</option>
              <option value="bedridden">Bedridden</option>
              <option value="mobility_limited">Mobility Limited</option>
              <option value="injury_recovery">Injury / Post-Op Recovery</option>
              <option value="overweight">Overweight</option>
              <option value="underweight">Underweight</option>
            </select>
          </div>

          {form.sex === 'female' && (
            <div>
              <label className="mb-1 block text-xs font-semibold">Are you pregnant?</label>
              <select
                value={form.pregnancy_status || 'not_pregnant'}
                onChange={(e) => setForm({ ...form, pregnancy_status: e.target.value })}
                className="undo-input"
              >
                <option value="not_pregnant">Not Pregnant</option>
                <option value="trimester_1">1st Trimester</option>
                <option value="trimester_2">2nd Trimester</option>
                <option value="trimester_3">3rd Trimester</option>
                <option value="postpartum">Postpartum</option>
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold">Available Exercise (min)</label>
            <input
              type="number"
              value={form.available_exercise_minutes ?? 20}
              onChange={(e) => setForm({ ...form, available_exercise_minutes: e.target.value })}
              className="undo-input"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['can_walk_independently', 'Walk independently'],
            ['can_stand_few_minutes', 'Stand a few minutes'],
            ['can_sit_comfortably', 'Sit comfortably'],
            ['can_lift_arms', 'Lift arms'],
            ['can_bend_knees', 'Bend knees comfortably'],
            ['can_low_impact', 'Perform low-impact moves'],
            ['pain_during_exercise', 'Pain during exercise'],
            ['doctor_restricted_activity', 'Doctor restricted activity'],
          ].map(([k, lbl]) => (
            <label key={k} className="flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 p-3 text-xs font-medium dark:border-slate-700">
              <input
                type="checkbox"
                checked={Boolean(form[k])}
                onChange={(e) => setForm({ ...form, [k]: e.target.checked })}
                className="h-4 w-4 accent-[#8ca91e]"
              />
              {lbl}
            </label>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Mobility Limitations (comma-separated)</label>
            <input
              type="text"
              value={form.limitations_text || ''}
              onChange={(e) => setForm({ ...form, limitations_text: e.target.value })}
              className="undo-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Allergies (comma-separated)</label>
            <input
              type="text"
              value={form.allergies_text || ''}
              onChange={(e) => setForm({ ...form, allergies_text: e.target.value })}
              className="undo-input"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Doctor Instructions</label>
          <textarea
            rows={2}
            value={form.doctor_instructions || ''}
            onChange={(e) => setForm({ ...form, doctor_instructions: e.target.value })}
            className="undo-input"
          />
        </div>

        <button type="submit" className="undo-btn-primary">
          <Save className="h-4 w-4" /> Save Changes & Reassess Plan
        </button>
      </form>
    </div>
  );
};

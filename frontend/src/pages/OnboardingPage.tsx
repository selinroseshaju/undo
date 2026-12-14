import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const GENDER_OPTIONS = [
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'prefer_not_to_say', label: 'Other / Prefer not to say' },
];

const PREGNANCY_OPTIONS = [
  { id: 'not_pregnant', label: 'No, I am not pregnant' },
  { id: 'trimester_1', label: 'Yes, 1st Trimester (Weeks 1–12)' },
  { id: 'trimester_2', label: 'Yes, 2nd Trimester (Weeks 13–27)' },
  { id: 'trimester_3', label: 'Yes, 3rd Trimester (Weeks 28–40)' },
  { id: 'postpartum', label: 'Recently delivered (Postpartum recovery)' },
];

const AGE_GROUPS = [
  { label: '18–25 years (Young Adult)', value: 22 },
  { label: '26–40 years (Adult)', value: 32 },
  { label: '41–60 years (Mid-Life)', value: 50 },
  { label: '61+ years (Senior / Elderly)', value: 68 },
];

const LIFESTYLE_CATEGORIES = [
  { id: 'office_worker', label: 'Office Worker (Desk job)' },
  { id: 'homemaker', label: 'Homemaker (Home activities)' },
  { id: 'college_student', label: 'College Student / Young Adult' },
  { id: 'elderly', label: 'Elderly Individual (65+)' },
  { id: 'pregnant', label: 'Pregnant Individual' },
  { id: 'bedridden', label: 'Bedridden / Strict Bed Rest' },
  { id: 'mobility_limited', label: 'Person with Mobility Limitations' },
  { id: 'injury_recovery', label: 'Recovering from Injury or Surgery' },
  { id: 'overweight', label: 'Overweight Wellness Support' },
  { id: 'underweight', label: 'Underweight Nutrition Support' },
];

const CONDITION_CHOICES = [
  'None / General Wellness',
  'Type 2 Diabetes Mellitus',
  'Hypertension (High Blood Pressure)',
  'Knee Osteoarthritis / Joint Pain',
  'Asthma',
  'Lower Back Pain',
  'Hypothyroidism',
  'Post-Operative / Surgical Recovery',
];

const MEDICATION_CHOICES = [
  { name: 'None', dosage: '', frequency: '' },
  { name: 'Metformin', dosage: '500mg', frequency: 'Twice daily after meals' },
  { name: 'Amlodipine', dosage: '5mg', frequency: 'Once daily' },
  { name: 'Levothyroxine', dosage: '50mcg', frequency: 'Once daily before breakfast' },
  { name: 'Prenatal Vitamin + Folic Acid', dosage: '400mcg', frequency: 'Once daily' },
  { name: 'Calcium + Vitamin D', dosage: '500mg', frequency: 'Once daily after lunch' },
  { name: 'Salbutamol Inhaler', dosage: 'As directed', frequency: 'As needed' },
];

const MOVEMENT_QUESTIONS = [
  { key: 'can_walk_independently', text: 'Can you walk on your own without help?' },
  { key: 'can_stand_few_minutes', text: 'Can you stand comfortably for a few minutes?' },
  { key: 'can_sit_comfortably', text: 'Can you sit comfortably in a chair?' },
  { key: 'can_lift_arms', text: 'Can you lift both arms comfortably?' },
  { key: 'can_bend_knees', text: 'Can you bend your knees without sharp pain?' },
  { key: 'can_low_impact', text: 'Can you do slow low-impact movements?' },
];

export const OnboardingPage: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [selectedConditions, setSelectedConditions] = useState<string[]>(['None / General Wellness']);
  const [customCondition, setCustomCondition] = useState('');
  const [selectedMeds, setSelectedMeds] = useState<string[]>(['None']);
  const [customMedName, setCustomMedName] = useState('');
  const [customMedDose, setCustomMedDose] = useState('');

  const [form, setForm] = useState<any>({
    age: 32,
    sex: 'prefer_not_to_say',
    height_cm: 168,
    weight_kg: 68,
    population_category: 'office_worker',
    pregnancy_status: 'not_pregnant',
    occupation: '',
    available_exercise_minutes: 20,
    preferred_workout_time: 'morning',
    can_walk_independently: true,
    can_stand_few_minutes: true,
    can_sit_comfortably: true,
    can_lift_arms: true,
    can_bend_knees: true,
    can_low_impact: true,
    pain_during_exercise: false,
    doctor_restricted_activity: false,
    doctor_instructions: '',
    dietary_type: 'vegetarian',
    allergies: [] as string[],
    food_budget: 'moderate',
    cooking_preference: 'home_cooked',
  });

  useEffect(() => {
    if (profile) {
      setForm((prev: any) => ({
        ...prev,
        ...profile,
        sex: profile.sex || 'prefer_not_to_say',
        allergies: profile.allergies || [],
      }));
    }
  }, [profile]);

  const toggleCondition = (item: string) => {
    if (item === 'None / General Wellness') {
      setSelectedConditions(['None / General Wellness']);
      return;
    }
    setSelectedConditions((prev) => {
      const cleaned = prev.filter((x) => x !== 'None / General Wellness');
      const next = cleaned.includes(item) ? cleaned.filter((x) => x !== item) : [...cleaned, item];
      return next.length > 0 ? next : ['None / General Wellness'];
    });
  };

  const toggleMed = (medName: string) => {
    if (medName === 'None') {
      setSelectedMeds(['None']);
      return;
    }
    setSelectedMeds((prev) => {
      const cleaned = prev.filter((x) => x !== 'None');
      const next = cleaned.includes(medName) ? cleaned.filter((x) => x !== medName) : [...cleaned, medName];
      return next.length > 0 ? next : ['None'];
    });
  };

  const toggleAllergy = (allergy: string) => {
    if (allergy === 'None') {
      setForm({ ...form, allergies: [] });
      return;
    }
    const curr: string[] = form.allergies || [];
    const next = curr.includes(allergy) ? curr.filter((a) => a !== allergy) : [...curr, allergy];
    setForm({ ...form, allergies: next });
  };

  const saveAndGoHome = async () => {
    setSaving(true);
    try {
      const finalSex = form.sex || 'prefer_not_to_say';
      const finalPreg = finalSex === 'female' ? form.pregnancy_status || 'not_pregnant' : 'not_pregnant';

      const payload = {
        age: Number(form.age) || 30,
        sex: finalSex,
        height_cm: Number(form.height_cm) || 165,
        weight_kg: Number(form.weight_kg) || 65,
        population_category: finalPreg !== 'not_pregnant' && finalPreg !== 'postpartum' ? 'pregnant' : form.population_category,
        pregnancy_status: finalPreg,
        occupation: form.occupation,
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
        dietary_type: form.dietary_type,
        allergies: form.allergies || [],
        food_budget: form.food_budget,
        cooking_preference: form.cooking_preference,
        onboarding_completed: true,
        change_reason: 'Saved personal health details during onboarding',
      };
      await api.updateProfile(payload);

      // Save selected conditions
      const condsToAdd = [
        ...selectedConditions.filter((c) => c !== 'None / General Wellness'),
        ...(customCondition.trim() ? [customCondition.trim()] : []),
      ];
      for (const cName of condsToAdd) {
        await api.addManualCondition({
          condition_name: cName,
          status: 'confirmed_diagnosis',
        });
      }

      // Save selected medications
      for (const mName of selectedMeds) {
        if (mName === 'None') continue;
        const found = MEDICATION_CHOICES.find((m) => m.name === mName);
        if (found) {
          await api.createMedication({
            medication_name: found.name,
            dosage: found.dosage,
            frequency: found.frequency,
            scheduled_times: found.frequency.toLowerCase().includes('twice') ? ['08:00', '20:00'] : ['08:00'],
          });
        }
      }
      if (customMedName.trim()) {
        await api.createMedication({
          medication_name: customMedName.trim(),
          dosage: customMedDose.trim() || 'As prescribed',
          frequency: 'Once daily',
          scheduled_times: ['08:00'],
        });
      }

      await refreshProfile();
      // Automatically go to the Homepage (/dashboard)
      navigate('/dashboard');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="undo-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-[#eaf3fc] px-3 py-1 text-xs font-bold text-[#2574bd]">
              Step {step} of 4 • Personal Health Details
            </span>
            <h1 className="mt-2 text-2xl font-bold text-[#111315] dark:text-white">
              Tell UNDO About Yourself
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Tap your choices below — once saved, your personalized Homepage opens automatically.
            </p>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-2.5 w-9 rounded-full transition ${
                  s <= step ? 'bg-[#8ca91e]' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        {/* STEP 1: Gender (+ Conditional Pregnancy ONLY for Female), Age, Height, Weight */}
        {step === 1 && (
          <div className="mt-6 space-y-6">
            <div>
              <p className="mb-2.5 text-sm font-bold text-[#111315] dark:text-white">1. What is your gender?</p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {GENDER_OPTIONS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        sex: g.id,
                        pregnancy_status: g.id === 'female' ? form.pregnancy_status : 'not_pregnant',
                      })
                    }
                    className={`rounded-2xl border px-4 py-3 text-left text-xs font-bold transition ${
                      form.sex === g.id
                        ? 'border-[#8ca91e] bg-[#f1f6dc] text-[#111315] dark:bg-[#8ca91e] dark:text-[#0f1115]'
                        : 'border-slate-200 bg-[#f6f9fc] text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-[#1b2530] dark:text-slate-200'
                    }`}
                  >
                    • {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Conditional Pregnancy Question ONLY when Gender is Female */}
            {form.sex === 'female' && (
              <div className="rounded-2xl border border-sky-200 bg-[#eaf3fc]/70 p-4 dark:border-sky-800 dark:bg-sky-950/30">
                <p className="mb-2.5 text-sm font-bold text-[#111315] dark:text-white">
                  Are you currently pregnant?
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {PREGNANCY_OPTIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setForm({ ...form, pregnancy_status: p.id })}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                        form.pregnancy_status === p.id
                          ? 'border-[#3b9ae8] bg-[#3b9ae8] text-white'
                          : 'border-white bg-white/90 text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-[#141c24] dark:text-slate-200'
                      }`}
                    >
                      • {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-2.5 text-sm font-bold text-[#111315] dark:text-white">2. What is your age group?</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {AGE_GROUPS.map((ag) => (
                  <button
                    key={ag.label}
                    type="button"
                    onClick={() => setForm({ ...form, age: ag.value })}
                    className={`rounded-2xl border px-4 py-3 text-left text-xs font-bold transition ${
                      Math.abs(Number(form.age) - ag.value) <= 7
                        ? 'border-[#8ca91e] bg-[#f1f6dc] text-[#111315] dark:bg-[#8ca91e] dark:text-[#0f1115]'
                        : 'border-slate-200 bg-[#f6f9fc] text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-[#1b2530] dark:text-slate-200'
                    }`}
                  >
                    • {ag.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-sm font-bold text-[#111315] dark:text-white">3. What are your exact age, height, and weight?</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Age (years)</label>
                  <input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className="undo-input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Height (cm)</label>
                  <input type="number" value={form.height_cm} onChange={(e) => setForm({ ...form, height_cm: e.target.value })} className="undo-input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Weight (kg)</label>
                  <input type="number" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} className="undo-input" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Health Conditions & Medications */}
        {step === 2 && (
          <div className="mt-6 space-y-6">
            <div>
              <p className="mb-2.5 text-sm font-bold text-[#111315] dark:text-white">
                4. Which lifestyle describes your daily routine best?
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {LIFESTYLE_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setForm({ ...form, population_category: c.id })}
                    className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                      form.population_category === c.id
                        ? 'border-[#8ca91e] bg-[#f1f6dc] text-[#111315] dark:bg-[#8ca91e] dark:text-[#0f1115]'
                        : 'border-slate-200 bg-[#f6f9fc] text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-[#1b2530] dark:text-slate-200'
                    }`}
                  >
                    • {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-sm font-bold text-[#111315] dark:text-white">
                5. Do you have any existing medical conditions?
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {CONDITION_CHOICES.map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => toggleCondition(cond)}
                    className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      selectedConditions.includes(cond)
                        ? 'border-[#3b9ae8] bg-[#eaf3fc] text-[#17558e] dark:bg-sky-950 dark:text-sky-200'
                        : 'border-slate-200 bg-[#f6f9fc] text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-[#1b2530] dark:text-slate-200'
                    }`}
                  >
                    • {cond}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={customCondition}
                onChange={(e) => setCustomCondition(e.target.value)}
                placeholder="Other condition (optional)"
                className="undo-input mt-2.5 text-xs"
              />
            </div>

            <div>
              <p className="mb-2.5 text-sm font-bold text-[#111315] dark:text-white">
                6. Which daily medications are you currently taking?
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {MEDICATION_CHOICES.map((med) => (
                  <button
                    key={med.name}
                    type="button"
                    onClick={() => toggleMed(med.name)}
                    className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      selectedMeds.includes(med.name)
                        ? 'border-[#8ca91e] bg-[#f1f6dc] text-[#111315] dark:bg-[#8ca91e] dark:text-[#0f1115]'
                        : 'border-slate-200 bg-[#f6f9fc] text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-[#1b2530] dark:text-slate-200'
                    }`}
                  >
                    • {med.name} {med.dosage ? `(${med.dosage})` : ''}
                  </button>
                ))}
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={customMedName}
                  onChange={(e) => setCustomMedName(e.target.value)}
                  placeholder="Other medicine name (optional)"
                  className="undo-input text-xs"
                />
                <input
                  type="text"
                  value={customMedDose}
                  onChange={(e) => setCustomMedDose(e.target.value)}
                  placeholder="Dosage e.g., 10mg (optional)"
                  className="undo-input text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Physical Movement Assessment (Single sentence + Yes/No pointwise buttons) */}
        {step === 3 && (
          <div className="mt-6 space-y-4">
            <p className="text-sm font-bold text-[#111315] dark:text-white">
              7. Answer each question so UNDO only suggests safe movements for you.
            </p>
            <div className="space-y-2.5">
              {MOVEMENT_QUESTIONS.map((q) => (
                <div
                  key={q.key}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-[#f6f9fc] px-4 py-3 dark:border-slate-700 dark:bg-[#1b2530]"
                >
                  <span className="text-xs font-semibold text-[#111315] dark:text-slate-100">{q.text}</span>
                  <div className="flex gap-2">
                    {[
                      { label: '• Yes', val: true },
                      { label: '• No', val: false },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setForm({ ...form, [q.key]: opt.val })}
                        className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                          Boolean(form[q.key]) === opt.val
                            ? 'bg-[#0f1115] text-white dark:bg-[#8ca91e] dark:text-[#0f1115]'
                            : 'bg-white text-slate-600 dark:bg-[#141c24] dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-800/40 dark:bg-amber-950/30">
                <span className="text-xs font-semibold">Do you feel pain while exercising?</span>
                <div className="flex gap-2">
                  {[true, false].map((v) => (
                    <button
                      key={String(v)}
                      type="button"
                      onClick={() => setForm({ ...form, pain_during_exercise: v })}
                      className={`rounded-full px-3.5 py-1 text-xs font-bold ${
                        Boolean(form.pain_during_exercise) === v ? 'bg-amber-700 text-white' : 'bg-white text-slate-700'
                      }`}
                    >
                      • {v ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-800/40 dark:bg-amber-950/30">
                <span className="text-xs font-semibold">Has your doctor restricted any physical exercise?</span>
                <div className="flex gap-2">
                  {[true, false].map((v) => (
                    <button
                      key={String(v)}
                      type="button"
                      onClick={() => setForm({ ...form, doctor_restricted_activity: v })}
                      className={`rounded-full px-3.5 py-1 text-xs font-bold ${
                        Boolean(form.doctor_restricted_activity) === v ? 'bg-amber-700 text-white' : 'bg-white text-slate-700'
                      }`}
                    >
                      • {v ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Daily Time & Food Preferences */}
        {step === 4 && (
          <div className="mt-6 space-y-5">
            <div>
              <p className="mb-2.5 text-sm font-bold text-[#111315] dark:text-white">
                8. How many minutes can you exercise each day?
              </p>
              <div className="flex flex-wrap gap-2">
                {[10, 15, 20, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setForm({ ...form, available_exercise_minutes: m })}
                    className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                      Number(form.available_exercise_minutes) === m
                        ? 'bg-[#8ca91e] text-white'
                        : 'bg-[#f6f9fc] text-slate-700 hover:bg-slate-100 dark:bg-[#1b2530] dark:text-slate-200'
                    }`}
                  >
                    • {m} minutes
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-sm font-bold text-[#111315] dark:text-white">
                9. What type of food do you eat?
              </p>
              <div className="grid gap-2 sm:grid-cols-4">
                {[
                  { id: 'vegetarian', label: 'Vegetarian' },
                  { id: 'eggetarian', label: 'Eggetarian' },
                  { id: 'non_vegetarian', label: 'Non-Vegetarian' },
                  { id: 'vegan', label: 'Vegan' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setForm({ ...form, dietary_type: d.id })}
                    className={`rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                      form.dietary_type === d.id
                        ? 'border-[#8ca91e] bg-[#f1f6dc] text-[#111315] dark:bg-[#8ca91e] dark:text-[#0f1115]'
                        : 'border-slate-200 bg-[#f6f9fc] text-slate-700 dark:border-slate-700 dark:bg-[#1b2530] dark:text-slate-200'
                    }`}
                  >
                    • {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-sm font-bold text-[#111315] dark:text-white">
                10. Do you have any food allergies?
              </p>
              <div className="flex flex-wrap gap-2">
                {['None', 'peanut', 'dairy', 'gluten', 'egg', 'seafood'].map((al) => {
                  const active = al === 'None' ? (form.allergies || []).length === 0 : (form.allergies || []).includes(al);
                  return (
                    <button
                      key={al}
                      type="button"
                      onClick={() => toggleAllergy(al)}
                      className={`rounded-full px-4 py-2 text-xs font-bold capitalize transition ${
                        active
                          ? 'bg-[#3b9ae8] text-white'
                          : 'bg-[#f6f9fc] text-slate-700 dark:bg-[#1b2530] dark:text-slate-200'
                      }`}
                    >
                      • {al}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl bg-[#eaf3fc] p-3.5 text-xs text-[#1d5e99] dark:bg-sky-950/40 dark:text-sky-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                All your details will be saved privately, and your Homepage will open automatically with personalized workouts and diet plans.
              </span>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5 dark:border-slate-800">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="undo-btn-secondary"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>

          {step < 4 ? (
            <button type="button" onClick={() => setStep((s) => Math.min(4, s + 1))} className="undo-btn-primary">
              Next Step <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button type="button" disabled={saving} onClick={saveAndGoHome} className="undo-btn-primary">
              <CheckCircle2 className="h-4 w-4" />
              {saving ? 'Saving Details...' : 'Save My Details & Open Homepage'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

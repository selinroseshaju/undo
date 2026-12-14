import React, { useEffect, useState } from 'react';
import { Pill, Plus, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

export const MedicationsPage: React.FC = () => {
  const [meds, setMeds] = useState<any[]>([]);
  const [form, setForm] = useState({
    medication_name: '',
    dosage: '',
    frequency: 'Once daily',
    time_input: '08:00',
    instructions: '',
    prescribed_by: '',
  });

  const load = () => {
    api.getMedications().then((r) => setMeds(r.medications || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.medication_name.trim() || !form.dosage.trim()) return;
    await api.createMedication({
      medication_name: form.medication_name,
      dosage: form.dosage,
      frequency: form.frequency,
      scheduled_times: form.time_input.split(',').map((t) => t.trim()).filter(Boolean),
      instructions: form.instructions,
      prescribed_by: form.prescribed_by,
    });
    setForm({ medication_name: '', dosage: '', frequency: 'Once daily', time_input: '08:00', instructions: '', prescribed_by: '' });
    load();
  };

  const toggleSlot = async (medId: number, slot: string, currentVal: boolean) => {
    await api.toggleMedication(medId, slot, !currentVal);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
            <Pill className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
            Prescribed Medication Reminders
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Track clinician-prescribed schedules or extract them directly by uploading a prescription.
          </p>
        </div>
        <Link to="/diagnosis" className="undo-btn-secondary py-2 text-xs">
          Upload Prescription Sheet
        </Link>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-800/15 bg-emerald-50/70 p-4 text-xs text-emerald-950 dark:border-emerald-400/20 dark:bg-emerald-950/40 dark:text-emerald-100">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
        <span>
          <strong>Strict Clinical Boundary:</strong> Medication reminders mirror your doctor's exact prescription. UNDO never alters prescribed doses, timings, or treatment duration independently.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={handleAdd} className="undo-card space-y-3 p-6 lg:col-span-2">
          <h2 className="text-base font-bold">Add Prescribed Medication</h2>
          <input
            type="text"
            required
            placeholder="Medication Name (e.g., Metformin)"
            value={form.medication_name}
            onChange={(e) => setForm({ ...form, medication_name: e.target.value })}
            className="undo-input"
          />
          <input
            type="text"
            required
            placeholder="Prescribed Dosage (e.g., 500mg)"
            value={form.dosage}
            onChange={(e) => setForm({ ...form, dosage: e.target.value })}
            className="undo-input"
          />
          <input
            type="text"
            placeholder="Frequency (e.g., Twice daily after meals)"
            value={form.frequency}
            onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            className="undo-input"
          />
          <div>
            <label className="mb-1 block text-xs font-semibold">Scheduled Times (comma-separated HH:MM)</label>
            <input
              type="text"
              value={form.time_input}
              onChange={(e) => setForm({ ...form, time_input: e.target.value })}
              placeholder="08:00, 20:00"
              className="undo-input"
            />
          </div>
          <input
            type="text"
            placeholder="Prescribed By (Doctor Name)"
            value={form.prescribed_by}
            onChange={(e) => setForm({ ...form, prescribed_by: e.target.value })}
            className="undo-input"
          />
          <textarea
            rows={2}
            placeholder="Clinician instructions (e.g., Take after breakfast)"
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            className="undo-input"
          />
          <button type="submit" className="undo-btn-primary w-full">
            <Plus className="h-4 w-4" /> Save Reminder
          </button>
        </form>

        <div className="undo-card space-y-3 p-6 lg:col-span-3">
          <h2 className="text-base font-bold">Today's Medication Checklist ({meds.length})</h2>
          {meds.map((m) => (
            <div key={m.id} className="rounded-2xl border border-gray-200 p-4 dark:border-emerald-800/30">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-base font-bold text-gray-900 dark:text-white">
                    {m.medication_name} <span className="text-emerald-700 dark:text-emerald-300">({m.dosage})</span>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-300">
                    {m.frequency} {m.prescribed_by ? `• Prescribed by ${m.prescribed_by}` : ''}
                  </div>
                  {m.instructions && <p className="mt-1 text-xs text-gray-500">{m.instructions}</p>}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {(m.scheduled_times || []).map((t: string) => {
                  const taken = Boolean(m.taken_today?.[t]);
                  return (
                    <button
                      key={t}
                      onClick={() => toggleSlot(m.id, t, taken)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        taken
                          ? 'bg-emerald-800 text-white dark:bg-emerald-600'
                          : 'border border-emerald-800/20 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-200'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t} — {taken ? 'Taken' : 'Mark Taken'}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {meds.length === 0 && <p className="text-sm text-gray-500">No active medications saved.</p>}
        </div>
      </div>
    </div>
  );
};

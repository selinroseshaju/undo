import React, { useEffect, useState } from 'react';
import { CalendarDays, Plus, Bell, CheckCircle2, Phone, Building2 } from 'lucide-react';
import { api } from '../api/client';

export const AppointmentsPage: React.FC = () => {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [form, setForm] = useState({
    doctor_name: '',
    specialty: '',
    hospital_name: '',
    contact_phone: '',
    appointment_date: new Date().toISOString().slice(0, 10),
    appointment_time: '10:30',
    follow_up_date: '',
    notes: '',
    reminder_enabled: true,
  });
  const [msg, setMsg] = useState('');

  const load = () => {
    api.getAppointments().then((r) => setAppointments(r.appointments || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.doctor_name.trim()) return;
    await api.createAppointment(form);
    setMsg('Doctor appointment added to your calendar!');
    setForm({ ...form, doctor_name: '', specialty: '', hospital_name: '', contact_phone: '', notes: '' });
    load();
  };

  const upcoming = appointments.filter((a) => a.status === 'upcoming');
  const past = appointments.filter((a) => a.status !== 'upcoming');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
          <CalendarDays className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
          Doctor Appointment Calendar
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Track clinic visits, hospital contacts, reminders, and follow-up dates in one place.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={handleCreate} className="undo-card space-y-3 p-6 lg:col-span-2">
          <h2 className="text-base font-bold">Add Doctor Appointment</h2>
          <input
            type="text"
            required
            placeholder="Doctor Name (e.g., Dr. Kavita Joshi)"
            value={form.doctor_name}
            onChange={(e) => setForm({ ...form, doctor_name: e.target.value })}
            className="undo-input"
          />
          <input
            type="text"
            placeholder="Specialty (e.g., Endocrinology, Orthopedics)"
            value={form.specialty}
            onChange={(e) => setForm({ ...form, specialty: e.target.value })}
            className="undo-input"
          />
          <input
            type="text"
            placeholder="Hospital / Clinic Name"
            value={form.hospital_name}
            onChange={(e) => setForm({ ...form, hospital_name: e.target.value })}
            className="undo-input"
          />
          <input
            type="text"
            placeholder="Doctor / Clinic Phone"
            value={form.contact_phone}
            onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
            className="undo-input"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Appointment Date</label>
              <input
                type="date"
                required
                value={form.appointment_date}
                onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                className="undo-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Time</label>
              <input
                type="time"
                value={form.appointment_time}
                onChange={(e) => setForm({ ...form, appointment_time: e.target.value })}
                className="undo-input"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Follow-Up Date (optional)</label>
            <input
              type="date"
              value={form.follow_up_date}
              onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })}
              className="undo-input"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Questions to ask or notes..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="undo-input"
          />
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={form.reminder_enabled}
              onChange={(e) => setForm({ ...form, reminder_enabled: e.target.checked })}
              className="h-4 w-4 accent-emerald-700"
            />
            Enable appointment reminder
          </label>
          <button type="submit" className="undo-btn-primary w-full">
            <Plus className="h-4 w-4" /> Save Appointment
          </button>
        </form>

        <div className="space-y-5 lg:col-span-3">
          <div className="undo-card p-6">
            <h2 className="text-base font-bold">Upcoming Appointments Calendar ({upcoming.length})</h2>
            <div className="mt-4 space-y-3">
              {upcoming.map((a) => (
                <div key={a.id} className="rounded-xl border border-emerald-900/10 bg-emerald-50/40 p-4 dark:border-emerald-400/15 dark:bg-[#0e1915]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-gray-900 dark:text-white">
                        {a.doctor_name} {a.specialty ? `• ${a.specialty}` : ''}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-600 dark:text-gray-300">
                        <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                          {a.appointment_date} at {a.appointment_time}
                        </span>
                        {a.hospital_name && (
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5" /> {a.hospital_name}
                          </span>
                        )}
                        {a.contact_phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5" /> {a.contact_phone}
                          </span>
                        )}
                      </div>
                      {a.follow_up_date && (
                        <div className="mt-1 text-xs text-gray-500">Follow-up target: {a.follow_up_date}</div>
                      )}
                      {a.notes && <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-300">{a.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      {a.reminder_enabled && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900">
                          <Bell className="h-3 w-3" /> Reminder On
                        </span>
                      )}
                      <button
                        onClick={async () => {
                          await api.updateAppointment(a.id, { status: 'completed' });
                          load();
                        }}
                        className="rounded-lg border border-emerald-700/20 px-2.5 py-1 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                      >
                        Mark Visited
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {upcoming.length === 0 && <p className="text-sm text-gray-500">No upcoming appointments.</p>}
            </div>
          </div>

          <div className="undo-card p-6">
            <h2 className="text-base font-bold">Previous Appointments ({past.length})</h2>
            <div className="mt-3 space-y-2">
              {past.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl bg-gray-50 p-3 text-xs dark:bg-[#0e1915]">
                  <div>
                    <strong>{a.doctor_name}</strong> — {a.appointment_date} ({a.hospital_name || 'Clinic'})
                  </div>
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {a.status}
                  </span>
                </div>
              ))}
              {past.length === 0 && <p className="text-xs text-gray-500">No past appointments logged yet.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

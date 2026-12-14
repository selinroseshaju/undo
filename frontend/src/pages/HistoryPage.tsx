import React, { useEffect, useState } from 'react';
import { History, RotateCcw, ShieldCheck, FileCheck2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const HistoryPage: React.FC = () => {
  const { refreshProfile } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [conditions, setConditions] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  // Verified correction form
  const [selectedCondId, setSelectedCondId] = useState<number | ''>('');
  const [correctedName, setCorrectedName] = useState('');
  const [correctedStatus, setCorrectedStatus] = useState('confirmed_diagnosis');
  const [verificationNote, setVerificationNote] = useState('');

  const load = async () => {
    const [hRes, cRes] = await Promise.all([api.getHealthHistory(), api.getConditions()]);
    setEvents(hRes.events || []);
    const conds = cRes.conditions || [];
    setConditions(conds);
    if (conds.length > 0 && !selectedCondId) {
      setSelectedCondId(conds[0].id);
      setCorrectedName(conds[0].name);
      setCorrectedStatus(conds[0].status);
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleUndo = async (eventId: number) => {
    setMsg('');
    try {
      const res = await api.undoHistoryEvent(eventId);
      setMsg(res.message);
      await load();
      await refreshProfile();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleVerifyCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCondId || !verificationNote.trim()) return;
    const res = await api.verifyMedicalCorrection({
      condition_id: Number(selectedCondId),
      corrected_name: correctedName,
      corrected_status: correctedStatus,
      verification_note: verificationNote,
    });
    setMsg(res.message);
    setVerificationNote('');
    await load();
    await refreshProfile();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
          <History className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
          UNDO Health History & Verified Corrections
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Undo accidental edits to lifestyle or exercise preferences anytime. Confirmed clinical records preserve a permanent, non-destructive audit trail.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Verified Medical Correction Box */}
        <form onSubmit={handleVerifyCorrection} className="undo-card space-y-3 p-6 lg:col-span-2">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <FileCheck2 className="h-5 w-5" />
            <h2 className="text-base font-bold">Verified Medical Record Correction</h2>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-300">
            Uploaded an inaccurate sheet or need to update a recorded condition? Submit an audited correction without erasing clinical history.
          </p>

          {conditions.length > 0 ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold">Select Condition Entry</label>
                <select
                  value={selectedCondId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setSelectedCondId(id);
                    const found = conditions.find((c) => c.id === id);
                    if (found) {
                      setCorrectedName(found.name);
                      setCorrectedStatus(found.status);
                    }
                  }}
                  className="undo-input"
                >
                  {conditions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Corrected Condition Name</label>
                <input
                  type="text"
                  value={correctedName}
                  onChange={(e) => setCorrectedName(e.target.value)}
                  className="undo-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Verified Status</label>
                <select
                  value={correctedStatus}
                  onChange={(e) => setCorrectedStatus(e.target.value)}
                  className="undo-input"
                >
                  <option value="confirmed_diagnosis">Confirmed Diagnosis</option>
                  <option value="suspected_self_reported">Self-Reported / Suspected</option>
                  <option value="unclear_lab_finding">Unclear Lab Finding</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Verification Reason (Required for Audit)</label>
                <textarea
                  rows={2}
                  required
                  minLength={4}
                  value={verificationNote}
                  onChange={(e) => setVerificationNote(e.target.value)}
                  placeholder="e.g., Uploaded wrong lab page; doctor clarified diagnosis is mild osteopenia."
                  className="undo-input"
                />
              </div>
              <button type="submit" className="undo-btn-primary w-full text-xs">
                Save Audited Medical Correction
              </button>
            </>
          ) : (
            <p className="text-xs text-gray-500">No medical condition records on file yet.</p>
          )}
        </form>

        {/* Audit Timeline */}
        <div className="undo-card p-6 lg:col-span-3">
          <h2 className="text-base font-bold">Auditable Change Timeline ({events.length})</h2>
          <div className="mt-4 space-y-3">
            {events.map((ev) => (
              <div key={ev.id} className="rounded-xl border border-gray-200 p-4 text-xs dark:border-emerald-800/30">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900 uppercase dark:bg-emerald-900/60 dark:text-emerald-200">
                        {ev.category}
                      </span>
                      <span className="font-bold text-gray-900 dark:text-white">{ev.field_path}</span>
                      {ev.is_clinical_record && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          <ShieldCheck className="h-3 w-3" /> Protected Clinical Audit
                        </span>
                      )}
                      {ev.undone && (
                        <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-700">Undone</span>
                      )}
                    </div>
                    <div className="mt-1 text-gray-600 dark:text-gray-300">
                      Actor: <strong>{ev.actor}</strong> • {ev.created_at ? new Date(ev.created_at).toLocaleString() : ''}
                    </div>
                    {ev.reason && <div className="mt-1 text-gray-700 dark:text-gray-200">Reason: {ev.reason}</div>}
                    <div className="mt-1.5 grid gap-1 text-[11px] text-gray-500 sm:grid-cols-2">
                      <div>Before: {JSON.stringify(ev.previous_value)}</div>
                      <div>After: {JSON.stringify(ev.new_value)}</div>
                    </div>
                  </div>

                  {ev.reversible && !ev.undone && (
                    <button
                      onClick={() => handleUndo(ev.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 dark:bg-emerald-600"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> UNDO
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { createWorker } from 'tesseract.js';
import {
  FileUp,
  Search,
  CheckCircle2,
  AlertTriangle,
  Stethoscope,
  Pill,
  HelpCircle,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const DiagnosisPage: React.FC = () => {
  const { refreshProfile } = useAuth();
  const [conditions, setConditions] = useState<any[]>([]);
  const [sampleSheets, setSampleSheets] = useState<any[]>([]);

  // Option A: Upload & OCR
  const [docKind, setDocKind] = useState('diagnosis_sheet');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [ocrProgress, setOcrProgress] = useState('');
  const [uploading, setUploading] = useState(false);
  const [extractedPreview, setExtractedPreview] = useState<any | null>(null);
  const [confirmConditionName, setConfirmConditionName] = useState('');
  const [confirmStatus, setConfirmStatus] = useState('confirmed_diagnosis');
  const [confirmDoctor, setConfirmDoctor] = useState('');
  const [confirmMsg, setConfirmMsg] = useState('');

  // Option B: Manual Search
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [manualStatus, setManualStatus] = useState('confirmed_diagnosis');
  const [symptomsText, setSymptomsText] = useState('');
  const [diagnosedBy, setDiagnosedBy] = useState('');
  const [manualResult, setManualResult] = useState<any | null>(null);

  const loadData = async () => {
    try {
      const [condRes, demoRes] = await Promise.all([api.getConditions(), api.getDemoProfiles()]);
      setConditions(condRes.conditions || []);
      setSampleSheets(demoRes.sample_sheets || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      api.searchConditions(searchQuery).then((r) => setSuggestions(r.results || [])).catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    setConfirmMsg('');
    setOcrProgress('');

    try {
      let ocrText = '';
      if (selectedFile.type.startsWith('image/')) {
        setOcrProgress('Running local OCR on uploaded image...');
        const worker = await createWorker('eng');
        const ret = await worker.recognize(selectedFile);
        ocrText = ret.data.text || '';
        await worker.terminate();
      }
      setOcrProgress('Extracting structured medical information...');
      const fd = new FormData();
      fd.append('file', selectedFile);
      fd.append('document_kind', docKind);
      fd.append('ocr_text', ocrText);

      const res = await api.uploadDiagnosis(fd);
      setExtractedPreview(res);
      setConfirmConditionName(res.extracted?.detected_condition || '');
      setConfirmStatus(
        res.extracted?.diagnosis_certainty === 'unclear_or_lab_only' ? 'unclear_lab_finding' : 'confirmed_diagnosis'
      );
    } catch (err: any) {
      setConfirmMsg(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
      setOcrProgress('');
    }
  };

  const handleSampleSheet = async (sheet: any) => {
    setUploading(true);
    setConfirmMsg('');
    try {
      const fd = new FormData();
      fd.append('document_kind', sheet.document_kind);
      fd.append('ocr_text', sheet.text);
      fd.append('sample_title', `${sheet.id}.txt`);
      const res = await api.uploadDiagnosis(fd);
      setExtractedPreview(res);
      setConfirmConditionName(res.extracted?.detected_condition || '');
      setConfirmStatus('confirmed_diagnosis');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDocument = async () => {
    if (!extractedPreview || !confirmConditionName.trim()) return;
    const res = await api.confirmDocument({
      document_id: extractedPreview.document_id,
      condition_name: confirmConditionName,
      status: confirmStatus,
      diagnosed_by: confirmDoctor,
      selected_medications: extractedPreview.extracted?.medications || [],
      confirmed_restrictions: extractedPreview.extracted?.possible_exercise_restrictions || [],
    });
    setConfirmMsg(res.message);
    setExtractedPreview(null);
    await loadData();
    await refreshProfile();
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const res = await api.addManualCondition({
      condition_name: searchQuery,
      status: manualStatus,
      diagnosed_by: diagnosedBy,
      symptoms: symptomsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setManualResult(res);
    await loadData();
    await refreshProfile();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">AI Disease & Diagnosis Recognition</h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Upload a diagnosis report or enter a condition manually. UNDO explains terms simply and never replaces a clinician's diagnosis.
          </p>
        </div>
      </div>

      {/* Two options side-by-side */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Option A: Upload */}
        <div className="undo-card p-6">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <FileUp className="h-5 w-5" />
            <h2 className="text-lg font-bold">Option A: Upload Medical Document</h2>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Supports PDF, JPG, PNG — diagnosis sheets, prescriptions, lab reports, and discharge summaries.
          </p>

          <form onSubmit={handleUploadSubmit} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Document Type</label>
              <select value={docKind} onChange={(e) => setDocKind(e.target.value)} className="undo-input">
                <option value="diagnosis_sheet">Medical Diagnosis Sheet</option>
                <option value="prescription">Prescription</option>
                <option value="lab_report">Laboratory Report (Not a confirmed diagnosis)</option>
                <option value="discharge_summary">Hospital Discharge Summary</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Select File (PDF, JPG, PNG)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.txt"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="undo-input"
              />
            </div>

            <button type="submit" disabled={!selectedFile || uploading} className="undo-btn-primary w-full">
              {uploading ? ocrProgress || 'Analyzing Document...' : 'Read & Extract Medical Info'}
            </button>
          </form>

          {/* 1-Click Sample Diagnosis Sheets for Demo */}
          <div className="mt-5 border-t border-gray-100 pt-4 dark:border-emerald-800/30">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" /> Demo Quick-Test Sample Sheets
            </div>
            <div className="space-y-2">
              {sampleSheets.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => handleSampleSheet(sh)}
                  className="w-full rounded-xl border border-emerald-800/15 bg-emerald-50/60 px-3.5 py-2.5 text-left text-xs font-semibold text-emerald-950 transition hover:bg-emerald-100 dark:border-emerald-400/20 dark:bg-emerald-950/50 dark:text-emerald-100"
                >
                  {sh.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Option B: Manual Condition Entry */}
        <div className="undo-card p-6">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <Search className="h-5 w-5" />
            <h2 className="text-lg font-bold">Option B: Enter Condition Manually</h2>
          </div>

          <form onSubmit={handleManualSubmit} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                What medical condition have you been diagnosed with?
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type condition name (e.g., Type 2 Diabetes, Knee Osteoarthritis, Pregnancy)..."
                className="undo-input text-base"
              />
            </div>

            {suggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {suggestions.slice(0, 6).map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setSearchQuery(s.name)}
                    className="rounded-lg border border-emerald-800/15 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900 hover:bg-emerald-100 dark:border-emerald-400/20 dark:bg-emerald-950/60 dark:text-emerald-200"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Diagnosis Certainty</label>
                <select value={manualStatus} onChange={(e) => setManualStatus(e.target.value)} className="undo-input">
                  <option value="confirmed_diagnosis">Confirmed by Doctor</option>
                  <option value="suspected_self_reported">Self-Reported / Suspected (Needs Doctor Review)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Doctor / Clinic Name (optional)</label>
                <input
                  type="text"
                  value={diagnosedBy}
                  onChange={(e) => setDiagnosedBy(e.target.value)}
                  placeholder="e.g., Dr. Nair, City Clinic"
                  className="undo-input"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Symptoms Entered Separately (comma-separated, optional)</label>
              <input
                type="text"
                value={symptomsText}
                onChange={(e) => setSymptomsText(e.target.value)}
                placeholder="e.g., morning stiffness, fatigue"
                className="undo-input"
              />
            </div>

            <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-950 dark:bg-amber-950/30 dark:text-amber-200">
              UNDO never diagnoses diseases from symptoms. Suspected entries are clearly flagged for physician confirmation.
            </div>

            <button type="submit" className="undo-btn-primary w-full">
              Save & Explain in Simple English
            </button>
          </form>

          {manualResult && (
            <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 text-xs dark:border-emerald-700/40 dark:bg-emerald-950/40">
              <div className="font-bold text-emerald-900 dark:text-emerald-200">{manualResult.name}</div>
              <p className="mt-1 leading-relaxed">{manualResult.plain_explanation}</p>
              <p className="mt-2 text-[11px] opacity-75">Source: {manualResult.source}</p>
            </div>
          )}
        </div>
      </div>

      {confirmMsg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-medium text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100">
          {confirmMsg}
        </div>
      )}

      {/* Extracted Review & Confirmation Panel */}
      {extractedPreview && (
        <div className="undo-card border-2 border-emerald-600/40 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100">
                Extraction Mode: {extractedPreview.extraction_mode}
              </span>
              <h2 className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
                Review Extracted Medical Information Before Saving
              </h2>
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-xl bg-emerald-50/50 p-4 dark:bg-[#0e1915]">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                <BookOpen className="h-4 w-4" /> Plain-English Summary
              </div>
              <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-200">
                {extractedPreview.extracted?.plain_english_summary}
              </p>

              <div className="text-xs font-bold uppercase text-gray-500">Relevant Findings</div>
              <ul className="list-disc space-y-1 pl-4 text-xs text-gray-700 dark:text-gray-300">
                {(extractedPreview.extracted?.extracted_findings || []).map((f: string, idx: number) => (
                  <li key={idx}>{f}</li>
                ))}
              </ul>

              {(extractedPreview.extracted?.medications || []).length > 0 && (
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-800 dark:text-emerald-300">
                    <Pill className="h-3.5 w-3.5" /> Extracted Medications (Prescribed)
                  </div>
                  <ul className="space-y-1 text-xs">
                    {extractedPreview.extracted.medications.map((m: any, idx: number) => (
                      <li key={idx} className="rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#121f1b]">
                        <strong>{m.medication_name}</strong> — {m.dosage} ({m.frequency})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-xl bg-gray-50 p-4 dark:bg-[#0e1915]">
              <div>
                <div className="text-xs font-bold uppercase text-amber-800 dark:text-amber-300">Possible Exercise Restrictions</div>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
                  {(extractedPreview.extracted?.possible_exercise_restrictions || []).map((r: string, i: number) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="text-xs font-bold uppercase text-emerald-800 dark:text-emerald-300">Dietary Considerations</div>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
                  {(extractedPreview.extracted?.dietary_considerations || []).map((d: string, i: number) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="flex items-center gap-1 text-xs font-bold uppercase text-blue-800 dark:text-blue-300">
                  <HelpCircle className="h-3.5 w-3.5" /> Questions Requiring Doctor Clarification
                </div>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
                  {(extractedPreview.extracted?.doctor_questions || []).map((q: string, i: number) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>

              {(extractedPreview.extracted?.missing_or_unclear || []).length > 0 && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950 dark:border-amber-600/40 dark:bg-amber-950/30 dark:text-amber-200">
                  <div className="flex items-center gap-1 font-bold">
                    <AlertTriangle className="h-3.5 w-3.5" /> Missing / Unclear Notes
                  </div>
                  <ul className="mt-1 list-disc pl-4">
                    {extractedPreview.extracted.missing_or_unclear.map((u: string, i: number) => (
                      <li key={i}>{u}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Confirmation Form */}
          <div className="mt-5 grid gap-3 border-t border-gray-200 pt-4 sm:grid-cols-3 dark:border-emerald-800/30">
            <div>
              <label className="mb-1 block text-xs font-semibold">Confirm Condition Name</label>
              <input
                type="text"
                value={confirmConditionName}
                onChange={(e) => setConfirmConditionName(e.target.value)}
                className="undo-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Confirmation Status</label>
              <select value={confirmStatus} onChange={(e) => setConfirmStatus(e.target.value)} className="undo-input">
                <option value="confirmed_diagnosis">Doctor-Confirmed Diagnosis</option>
                <option value="unclear_lab_finding">Lab Finding / Needs Doctor Review</option>
                <option value="suspected_self_reported">Suspected / Self-Reported</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Clinician Name (optional)</label>
              <input
                type="text"
                value={confirmDoctor}
                onChange={(e) => setConfirmDoctor(e.target.value)}
                placeholder="e.g., Dr. Rao"
                className="undo-input"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setExtractedPreview(null)} className="undo-btn-secondary">
              Discard Preview
            </button>
            <button type="button" onClick={handleConfirmDocument} className="undo-btn-primary">
              <CheckCircle2 className="h-4 w-4" /> Confirm & Update My Health Profile
            </button>
          </div>
        </div>
      )}

      {/* Existing Confirmed/Recorded Conditions */}
      <div className="undo-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white">
          <Stethoscope className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
          Recorded Conditions on Your Profile ({conditions.length})
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {conditions.map((c) => (
            <div key={c.id} className="rounded-xl border border-gray-200 p-4 dark:border-emerald-800/30">
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-gray-900 dark:text-white">{c.name}</div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    c.status === 'confirmed_diagnosis'
                      ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                      : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                  }`}
                >
                  {c.status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-gray-600 dark:text-gray-300">{c.plain_explanation}</p>
              {c.diagnosed_by && (
                <div className="mt-2 text-[11px] font-medium text-gray-500">Clinician: {c.diagnosed_by}</div>
              )}
            </div>
          ))}
          {conditions.length === 0 && (
            <p className="text-sm text-gray-500">No medical conditions recorded yet. Upload a report or enter one above.</p>
          )}
        </div>
      </div>
    </div>
  );
};

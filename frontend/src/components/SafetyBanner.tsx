import React from 'react';
import { ShieldAlert, Stethoscope } from 'lucide-react';

interface SafetyBannerProps {
  safetyContext?: {
    requires_clearance?: boolean;
    clearance_reasons?: string[];
    is_bedridden?: boolean;
    is_pregnant?: boolean;
    is_underweight?: boolean;
  };
}

export const SafetyBanner: React.FC<SafetyBannerProps> = ({ safetyContext }) => {
  if (!safetyContext?.requires_clearance) return null;

  return (
    <div className="rounded-2xl border border-amber-300/70 bg-amber-50/90 p-4 text-amber-950 shadow-sm dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-xl bg-amber-200/70 p-2 text-amber-900 dark:bg-amber-800/60 dark:text-amber-200">
          <Stethoscope className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 font-semibold">
            <span>Clinician Guidance & Safety Gate Active</span>
            <ShieldAlert className="h-4 w-4 text-amber-700 dark:text-amber-300" />
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed opacity-90">
            {(safetyContext.clearance_reasons || []).map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs font-medium opacity-80">
            UNDO filters out high-risk exercises automatically and keeps recommendations conservative until your clinician clears progression.
          </p>
        </div>
      </div>
    </div>
  );
};

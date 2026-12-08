import { AlertTriangle, CheckCircle2, SlidersHorizontal, X } from 'lucide-react';
import type { ScheduleValidationResult, UserProfile } from '../types/workout';

interface ScheduleAssessmentModalProps {
  assessment: ScheduleValidationResult;
  profile: UserProfile;
  isGenerating: boolean;
  onApplySuggested: () => void;
  onConfirmCurrent: () => void;
  onEditManually: () => void;
}

export function ScheduleAssessmentModal({
  assessment,
  profile,
  isGenerating,
  onApplySuggested,
  onConfirmCurrent,
  onEditManually,
}: ScheduleAssessmentModalProps) {
  const isUnsafe = assessment.severity === 'unsafe';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-assessment-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                isUnsafe ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'
              }`}
            >
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p
                className={`text-xs font-semibold tracking-wide ${
                  isUnsafe ? 'text-red-700' : 'text-amber-700'
                }`}
              >
                {isUnsafe ? 'Schedule Safety & Realism Review' : 'Schedule Realism Notice'}
              </p>
              <h3
                id="schedule-assessment-title"
                className="text-lg font-semibold text-slate-900 mt-0.5"
              >
                {assessment.headline}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onEditManually}
            disabled={isGenerating}
            aria-label="Close and edit schedule"
            className="text-slate-400 hover:text-slate-700 p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-4 space-y-4">
          {assessment.concerns.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500">Key Considerations</p>
              <ul className="space-y-1.5 text-sm text-slate-700">
                {assessment.concerns.map((concern, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-slate-400 mt-1 text-xs" aria-hidden="true">
                      •
                    </span>
                    <span>{concern}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
            <p className="text-xs font-semibold text-slate-700">Suggested Alternative</p>
            <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-slate-900 tabular-nums">
              <span>{assessment.suggestedFrequency} days / week</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>{assessment.suggestedDuration} minutes / session</span>
              <span className="text-slate-400 font-normal text-xs">
                (vs. requested {profile.trainingFrequency} days · {profile.workoutDuration} min)
              </span>
            </div>
            {assessment.suggestionSummary && (
              <p className="text-sm text-slate-600 leading-relaxed">
                {assessment.suggestionSummary}
              </p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onEditManually}
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Adjust Schedule</span>
          </button>

          {!isUnsafe && (
            <button
              type="button"
              onClick={onConfirmCurrent}
              disabled={isGenerating}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Keep Current &amp; Generate</span>
            </button>
          )}

          <button
            type="button"
            onClick={onApplySuggested}
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isGenerating ? 'Generating...' : 'Apply Suggested & Generate'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { ArrowLeftRight, Loader2, X } from 'lucide-react';
import type { Exercise, TrainingDay } from '../types/workout';

interface ReplaceExerciseModalProps {
  day: TrainingDay;
  exercise: Exercise;
  isSubmitting: boolean;
  error: string | null;
  onConfirm: (reason: string, preferredAlternative: string) => void;
  onClose: () => void;
}

const COMMON_REASONS = [
  'Equipment unavailable or occupied',
  'Joint discomfort or limitation',
  'Prefer a different movement pattern',
  'Too difficult for current level',
];

export function ReplaceExerciseModal({
  day,
  exercise,
  isSubmitting,
  error,
  onConfirm,
  onClose,
}: ReplaceExerciseModalProps) {
  const [reason, setReason] = useState('');
  const [preferredAlternative, setPreferredAlternative] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(reason.trim(), preferredAlternative.trim());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="replace-exercise-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold text-orange-700">
              Day {day.dayNumber} · {day.focus}
            </p>
            <h3
              id="replace-exercise-title"
              className="text-lg font-semibold text-slate-900 mt-0.5"
            >
              Replace {exercise.name}
            </h3>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {exercise.targetedMuscles} · {exercise.sets} sets × {exercise.reps} · Rest{' '}
              {exercise.restPeriod}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close replacement dialog"
            className="text-slate-400 hover:text-slate-700 p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="py-4 space-y-4">
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="replace-reason" className="text-sm font-medium text-slate-800">
                Reason for Replacement
              </label>
              <span className="text-xs text-slate-500">Optional</span>
            </div>
            <input
              id="replace-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Shoulder feels tight, or cable station is busy"
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {COMMON_REASONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReason(item)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                    reason === item
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="preferred-alt" className="text-sm font-medium text-slate-800">
                Preferred Alternative
              </label>
              <span className="text-xs text-slate-500">Optional</span>
            </div>
            <input
              id="preferred-alt"
              type="text"
              value={preferredAlternative}
              onChange={(e) => setPreferredAlternative(e.target.value)}
              placeholder="Leave blank for AI recommendation, or specify e.g. Dumbbell Goblet Squat"
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
            />
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{isSubmitting ? 'Finding Replacement...' : 'Replace Exercise'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

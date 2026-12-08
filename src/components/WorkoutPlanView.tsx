import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Clock,
  Download,
  Loader2,
  SlidersHorizontal,
  Check,
} from 'lucide-react';
import type { Exercise, TrainingDay, WorkoutPlan } from '../types/workout';

interface WorkoutPlanViewProps {
  plan: WorkoutPlan;
  isModifyingPlan: boolean;
  recentlyReplacedId: string | null;
  onReplaceExercise: (day: TrainingDay, exerciseIndex: number, exercise: Exercise) => void;
  onModifyPlan: (modificationRequest: string) => Promise<void>;
  onDownloadPdf: () => void;
}

export function WorkoutPlanView({
  plan,
  isModifyingPlan,
  recentlyReplacedId,
  onReplaceExercise,
  onModifyPlan,
  onDownloadPdf,
}: WorkoutPlanViewProps) {
  const [activeTab, setActiveTab] = useState<'all' | number>(
    plan.trainingDays[0]?.dayNumber ?? 'all'
  );
  const [showModifyBox, setShowModifyBox] = useState(false);
  const [modifyInput, setModifyInput] = useState('');
  const [modifyError, setModifyError] = useState<string | null>(null);

  useEffect(() => {
    if (
      activeTab !== 'all' &&
      !plan.trainingDays.some((d) => d.dayNumber === activeTab)
    ) {
      setActiveTab(plan.trainingDays[0]?.dayNumber ?? 'all');
    }
  }, [plan.trainingDays, activeTab]);

  const selectedDays =
    activeTab === 'all'
      ? plan.trainingDays
      : plan.trainingDays.filter((d) => d.dayNumber === activeTab);

  // Fallback if activeTab points to a dayNumber that changed after a modification
  const daysToRender = selectedDays.length > 0 ? selectedDays : plan.trainingDays;

  const handleModifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = modifyInput.trim();
    if (!trimmed) {
      setModifyError('Describe what you would like to change in your schedule.');
      return;
    }
    setModifyError(null);
    await onModifyPlan(trimmed);
    setModifyInput('');
    setShowModifyBox(false);
  };

  return (
    <div id="weekly-schedule" className="space-y-6">
      {/* Split Overview & Primary Actions */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-orange-700 tracking-wide">
              Recommended Training Split
            </p>
            <h2
              className="text-2xl font-bold text-slate-900 tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              {plan.recommendedSplit}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">{plan.splitRationale}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowModifyBox((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Modify Schedule</span>
            </button>
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        {/* Inline Schedule Modification Request Box */}
        {showModifyBox && (
          <form
            onSubmit={handleModifySubmit}
            className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="modify-plan-input"
                className="text-sm font-semibold text-slate-900"
              >
                Request Overall Schedule Changes
              </label>
              <button
                type="button"
                onClick={() => setShowModifyBox(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Ask to adjust training focus, swap days, reduce volume, or accommodate a new preference while keeping your current profile.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="modify-plan-input"
                type="text"
                value={modifyInput}
                onChange={(e) => setModifyInput(e.target.value)}
                placeholder="e.g., Swap Tuesday and Thursday, or add more core exercises"
                className="flex-1 h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
              />
              <button
                type="submit"
                disabled={isModifyingPlan}
                className="inline-flex items-center justify-center gap-2 px-4 h-10 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isModifyingPlan && (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                )}
                <span>{isModifyingPlan ? 'Updating Plan...' : 'Apply Changes'}</span>
              </button>
            </div>
            {modifyError && <p className="text-xs text-red-600">{modifyError}</p>}
          </form>
        )}

        {/* Weekly 7-Day Schedule Overview */}
        <div className="pt-5">
          <p className="text-xs font-semibold text-slate-500 mb-3">Weekly Training Schedule</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {plan.weeklySchedule.map((day) => {
              const isSelected =
                day.isTrainingDay &&
                typeof day.trainingDayNumber === 'number' &&
                activeTab === day.trainingDayNumber;

              if (day.isTrainingDay && typeof day.trainingDayNumber === 'number') {
                return (
                  <button
                    key={day.dayName}
                    type="button"
                    onClick={() => setActiveTab(day.trainingDayNumber!)}
                    className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-900'
                    }`}
                  >
                    <p
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-orange-400' : 'text-orange-700'
                      }`}
                    >
                      {day.dayName}
                    </p>
                    <p className="text-xs font-medium mt-1 line-clamp-2 leading-snug">
                      {day.sessionTitle}
                    </p>
                  </button>
                );
              }

              return (
                <div
                  key={day.dayName}
                  className="p-3 rounded-lg border border-slate-100 bg-white text-slate-400"
                >
                  <p className="text-xs font-medium text-slate-500">{day.dayName}</p>
                  <p className="text-xs mt-1 leading-snug">{day.sessionTitle || 'Rest Day'}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Training Day Tabs */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div
          role="tablist"
          aria-label="Training day sessions"
          className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full"
        >
          {plan.trainingDays.map((day) => {
            const isActive = activeTab === day.dayNumber;
            return (
              <button
                key={day.dayNumber}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveTab(day.dayNumber)}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Day {day.dayNumber}
              </button>
            );
          })}
          <button
            role="tab"
            aria-selected={activeTab === 'all'}
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Days
          </button>
        </div>

        <p className="text-xs text-slate-500 tabular-nums">
          {plan.trainingDays.length} training{' '}
          {plan.trainingDays.length === 1 ? 'session' : 'sessions'} per week
        </p>
      </div>

      {/* Individual Training-Day Cards with Structured Exercise Tables */}
      <div className="space-y-5">
        {daysToRender.map((day) => (
          <section
            key={day.dayNumber}
            aria-label={`Day ${day.dayNumber} workout`}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-slate-50/60">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-orange-700">Day {day.dayNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>{day.dayName}</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mt-0.5">{day.focus}</h3>
              </div>

              <div className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 tabular-nums shrink-0">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>Est. {day.estimatedDurationMinutes} min</span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span>{day.exercises.length} exercises</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-white">
                    <th scope="col" className="py-3 pl-6 pr-4">
                      Exercise
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Targeted Muscles
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Sets
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Reps
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Rest
                    </th>
                    <th scope="col" className="py-3 pl-4 pr-6 text-right">
                      Modify
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {day.exercises.map((exercise, idx) => {
                    const wasJustReplaced = recentlyReplacedId === exercise.id;
                    return (
                      <tr
                        key={exercise.id || `${day.dayNumber}-${idx}`}
                        className={`transition-colors ${
                          wasJustReplaced
                            ? 'bg-emerald-50/60'
                            : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-3.5 pl-6 pr-4 align-top">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              {exercise.name}
                            </span>
                            {wasJustReplaced && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                Updated
                              </span>
                            )}
                          </div>
                          {exercise.notes && (
                            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed max-w-md">
                              {exercise.notes}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 align-top">
                          {exercise.targetedMuscles}
                        </td>
                        <td
                          className="py-3.5 px-4 text-right font-medium text-slate-900 align-top tabular-nums"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {exercise.sets}
                        </td>
                        <td
                          className="py-3.5 px-4 text-right font-medium text-slate-900 align-top tabular-nums whitespace-nowrap"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {exercise.reps}
                        </td>
                        <td
                          className="py-3.5 px-4 text-right text-slate-600 align-top tabular-nums whitespace-nowrap"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {exercise.restPeriod}
                        </td>
                        <td className="py-3.5 pl-4 pr-6 text-right align-top">
                          <button
                            type="button"
                            onClick={() => onReplaceExercise(day, idx, exercise)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-orange-600 hover:text-orange-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Replace Exercise</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

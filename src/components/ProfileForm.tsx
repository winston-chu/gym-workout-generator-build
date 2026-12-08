import type { FormEvent } from 'react';
import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';
import type {
  EquipmentOption,
  TrainingExperience,
  UserProfile,
  ValidationErrors,
} from '../types/workout';

interface ProfileFormProps {
  profile: UserProfile;
  errors: ValidationErrors;
  isSubmitting: boolean;
  submitLabel: string;
  hasPlan: boolean;
  onChange: (updated: UserProfile) => void;
  onSubmit: () => void;
  onReset: () => void;
}

const EXPERIENCE_OPTIONS: TrainingExperience[] = ['Beginner', 'Intermediate', 'Advanced'];

const EQUIPMENT_OPTIONS: EquipmentOption[] = [
  'Commercial gym',
  'Dumbbells only',
  'Barbells and dumbbells',
  'Machines only',
  'Bodyweight only',
  'Custom equipment',
];

const FREQUENCY_OPTIONS = [1, 2, 3, 4, 5, 6, 7];
const DURATION_OPTIONS = [30, 45, 60, 75, 90, 105, 120];
const GOAL_EXAMPLES = ['Muscle hypertrophy', 'Strength', 'Weight loss', 'Muscular endurance'];

export function ProfileForm({
  profile,
  errors,
  isSubmitting,
  submitLabel,
  hasPlan,
  onChange,
  onSubmit,
  onReset,
}: ProfileFormProps) {
  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const updateField = <K extends keyof UserProfile>(field: K, value: UserProfile[K]) => {
    onChange({
      ...profile,
      [field]: value,
    });
  };

  const handleDurationStep = (delta: number) => {
    const current = typeof profile.workoutDuration === 'number' ? profile.workoutDuration : 60;
    const next = Math.min(120, Math.max(30, current + delta));
    updateField('workoutDuration', next);
  };

  return (
    <section
      id="profile-form"
      aria-labelledby="profile-form-heading"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex items-start justify-between gap-4 pb-5 mb-6 border-b border-slate-100">
        <div>
          <h2
            id="profile-form-heading"
            className="text-xl font-semibold text-slate-900 tracking-tight"
          >
            Training Profile
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Complete all required fields to build a realistic weekly plan.
          </p>
        </div>
        {hasPlan && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 py-1.5 px-2.5 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <form onSubmit={handleFormSubmit} noValidate className="space-y-5">
        {/* Age */}
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label htmlFor="age-input" className="text-sm font-medium text-slate-800">
              Age
            </label>
            <span className="text-xs font-medium text-orange-700">Required</span>
          </div>
          <input
            id="age-input"
            type="number"
            min={18}
            max={100}
            step={1}
            inputMode="numeric"
            placeholder="18 or older"
            value={profile.age}
            onChange={(e) => {
              const raw = e.target.value;
              updateField('age', raw === '' ? '' : Number(raw));
            }}
            aria-invalid={Boolean(errors.age)}
            className={`w-full h-10 px-3 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors tabular-nums ${
              errors.age ? 'border-red-500' : 'border-slate-300'
            }`}
          />
          {errors.age && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600" role="alert">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.age}</span>
            </p>
          )}
        </div>

        {/* Fitness Goal */}
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label htmlFor="goal-input" className="text-sm font-medium text-slate-800">
              Fitness Goal
            </label>
            <span className="text-xs font-medium text-orange-700">Required</span>
          </div>
          <input
            id="goal-input"
            type="text"
            placeholder="e.g., Muscle hypertrophy, strength, weight loss"
            value={profile.fitnessGoal}
            onChange={(e) => updateField('fitnessGoal', e.target.value)}
            aria-invalid={Boolean(errors.fitnessGoal)}
            className={`w-full h-10 px-3 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors ${
              errors.fitnessGoal ? 'border-red-500' : 'border-slate-300'
            }`}
          />
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span>Examples:</span>
            {GOAL_EXAMPLES.map((example, index) => (
              <span key={example} className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateField('fitnessGoal', example)}
                  className="text-slate-600 hover:text-orange-700 underline underline-offset-2 cursor-pointer transition-colors"
                >
                  {example}
                </button>
                {index < GOAL_EXAMPLES.length - 1 && (
                  <span aria-hidden="true" className="text-slate-300">
                    /
                  </span>
                )}
              </span>
            ))}
          </div>
          {errors.fitnessGoal && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600" role="alert">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.fitnessGoal}</span>
            </p>
          )}
        </div>

        {/* Training Experience */}
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label htmlFor="experience-select" className="text-sm font-medium text-slate-800">
              Training Experience
            </label>
            <span className="text-xs font-medium text-orange-700">Required</span>
          </div>
          <select
            id="experience-select"
            value={profile.trainingExperience}
            onChange={(e) =>
              updateField('trainingExperience', e.target.value as TrainingExperience | '')
            }
            aria-invalid={Boolean(errors.trainingExperience)}
            className={`w-full h-10 px-3 text-sm bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors ${
              errors.trainingExperience ? 'border-red-500' : 'border-slate-300'
            }`}
          >
            <option value="">Select experience level</option>
            {EXPERIENCE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          {errors.trainingExperience && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600" role="alert">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.trainingExperience}</span>
            </p>
          )}
        </div>

        {/* Available Equipment */}
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label htmlFor="equipment-select" className="text-sm font-medium text-slate-800">
              Available Equipment
            </label>
            <span className="text-xs font-medium text-orange-700">Required</span>
          </div>
          <select
            id="equipment-select"
            value={profile.availableEquipment}
            onChange={(e) =>
              updateField('availableEquipment', e.target.value as EquipmentOption | '')
            }
            aria-invalid={Boolean(errors.availableEquipment)}
            className={`w-full h-10 px-3 text-sm bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors ${
              errors.availableEquipment ? 'border-red-500' : 'border-slate-300'
            }`}
          >
            <option value="">Select available equipment</option>
            {EQUIPMENT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          {errors.availableEquipment && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600" role="alert">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.availableEquipment}</span>
            </p>
          )}

          {profile.availableEquipment === 'Custom equipment' && (
            <div className="mt-3">
              <div className="flex items-baseline justify-between mb-1.5">
                <label htmlFor="custom-equipment-input" className="text-xs font-medium text-slate-700">
                  Specify Custom Equipment
                </label>
                <span className="text-xs font-medium text-orange-700">Required</span>
              </div>
              <input
                id="custom-equipment-input"
                type="text"
                placeholder="e.g., Adjustable dumbbells, pull-up bar, resistance bands"
                value={profile.customEquipment}
                onChange={(e) => updateField('customEquipment', e.target.value)}
                aria-invalid={Boolean(errors.customEquipment)}
                className={`w-full h-10 px-3 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors ${
                  errors.customEquipment ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.customEquipment && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600" role="alert">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.customEquipment}</span>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Training Frequency */}
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <span id="frequency-label" className="text-sm font-medium text-slate-800">
              Training Frequency (days/week)
            </span>
            <span className="text-xs font-medium text-orange-700">Required</span>
          </div>
          <div
            role="group"
            aria-labelledby="frequency-label"
            className="grid grid-cols-7 gap-1.5"
          >
            {FREQUENCY_OPTIONS.map((days) => {
              const isSelected = profile.trainingFrequency === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => updateField('trainingFrequency', days)}
                  aria-pressed={isSelected}
                  className={`h-10 rounded-lg text-sm font-semibold tabular-nums border transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400 hover:bg-slate-50'
                  }`}
                >
                  {days}
                </button>
              );
            })}
          </div>
          {errors.trainingFrequency && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600" role="alert">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.trainingFrequency}</span>
            </p>
          )}
        </div>

        {/* Workout Duration */}
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label htmlFor="duration-input" className="text-sm font-medium text-slate-800">
              Workout Duration (minutes)
            </label>
            <span className="text-xs font-medium text-orange-700">Required</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleDurationStep(-15)}
              disabled={typeof profile.workoutDuration === 'number' && profile.workoutDuration <= 30}
              className="h-10 px-3 text-sm font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 rounded-lg border border-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed tabular-nums"
              aria-label="Decrease duration by 15 minutes"
            >
              -15m
            </button>
            <input
              id="duration-input"
              type="number"
              min={30}
              max={120}
              step={15}
              inputMode="numeric"
              placeholder="30 to 120 (step 15)"
              value={profile.workoutDuration}
              onChange={(e) => {
                const raw = e.target.value;
                updateField('workoutDuration', raw === '' ? '' : Number(raw));
              }}
              aria-invalid={Boolean(errors.workoutDuration)}
              className={`w-full h-10 px-3 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors tabular-nums ${
                errors.workoutDuration ? 'border-red-500' : 'border-slate-300'
              }`}
            />
            <button
              type="button"
              onClick={() => handleDurationStep(15)}
              disabled={typeof profile.workoutDuration === 'number' && profile.workoutDuration >= 120}
              className="h-10 px-3 text-sm font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 rounded-lg border border-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed tabular-nums"
              aria-label="Increase duration by 15 minutes"
            >
              +15m
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {DURATION_OPTIONS.map((mins) => {
              const isSelected = profile.workoutDuration === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => updateField('workoutDuration', mins)}
                  className={`px-2 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {mins === 60 ? '60m' : mins === 120 ? '120m' : `${mins}m`}
                </button>
              );
            })}
          </div>
          {errors.workoutDuration && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600" role="alert">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.workoutDuration}</span>
            </p>
          )}
        </div>

        {/* Additional Details */}
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label htmlFor="additional-details" className="text-sm font-medium text-slate-800">
              Additional Details
            </label>
            <span className="text-xs font-medium text-slate-500">Optional</span>
          </div>
          <textarea
            id="additional-details"
            rows={3}
            placeholder="Injuries, physical limitations, joint sensitivity, or exercises you want to include or avoid"
            value={profile.additionalDetails}
            onChange={(e) => updateField('additionalDetails', e.target.value)}
            className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600 transition-colors resize-y"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 px-5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
          <span>{submitLabel}</span>
        </button>
      </form>
    </section>
  );
}

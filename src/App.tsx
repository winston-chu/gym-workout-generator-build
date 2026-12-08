import { useEffect, useState } from 'react';
import { AlertCircle, CalendarCheck2, Dumbbell, FileText, RefreshCw } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { ProfileForm } from './components/ProfileForm';
import { ScheduleAssessmentModal } from './components/ScheduleAssessmentModal';
import { WorkoutPlanView } from './components/WorkoutPlanView';
import { ReplaceExerciseModal } from './components/ReplaceExerciseModal';
import { WorkoutGuidance } from './components/WorkoutGuidance';
import { exportWorkoutPlanPdf } from './utils/pdfExport';
import type {
  Exercise,
  ScheduleValidationResult,
  TrainingDay,
  UserProfile,
  ValidationErrors,
  WorkoutPlan,
} from './types/workout';

const PROFILE_STORAGE_KEY = 'gym_workout_generator_profile_v1';
const PLAN_STORAGE_KEY = 'gym_workout_generator_plan_v1';

const EMPTY_PROFILE: UserProfile = {
  age: '',
  fitnessGoal: '',
  trainingExperience: '',
  availableEquipment: '',
  customEquipment: '',
  trainingFrequency: '',
  workoutDuration: '',
  additionalDetails: '',
};

function validateProfileClient(profile: UserProfile): ValidationErrors {
  const errors: ValidationErrors = {};

  if (profile.age === '' || Number.isNaN(Number(profile.age))) {
    errors.age = 'Age is required.';
  } else if (!Number.isInteger(Number(profile.age)) || Number(profile.age) < 18 || Number(profile.age) > 100) {
    errors.age = 'Please enter a valid adult age (18 or older).';
  }

  const goal = profile.fitnessGoal.trim();
  if (!goal) {
    errors.fitnessGoal = 'Fitness goal is required.';
  } else if (goal.length < 3) {
    errors.fitnessGoal = 'Please describe your fitness goal (at least 3 characters).';
  }

  if (!profile.trainingExperience) {
    errors.trainingExperience = 'Please select your training experience level.';
  }

  if (!profile.availableEquipment) {
    errors.availableEquipment = 'Please select your available equipment.';
  }

  if (profile.availableEquipment === 'Custom equipment' && !profile.customEquipment.trim()) {
    errors.customEquipment = 'Please specify your custom equipment.';
  }

  if (profile.trainingFrequency === '' || Number.isNaN(Number(profile.trainingFrequency))) {
    errors.trainingFrequency = 'Please select how many days per week you can train.';
  } else if (
    !Number.isInteger(Number(profile.trainingFrequency)) ||
    Number(profile.trainingFrequency) < 1 ||
    Number(profile.trainingFrequency) > 7
  ) {
    errors.trainingFrequency = 'Training frequency must be between 1 and 7 days per week.';
  }

  if (profile.workoutDuration === '' || Number.isNaN(Number(profile.workoutDuration))) {
    errors.workoutDuration = 'Please enter your workout duration in minutes.';
  } else {
    const dur = Number(profile.workoutDuration);
    if (!Number.isInteger(dur) || dur < 30 || dur > 120 || dur % 15 !== 0) {
      errors.workoutDuration =
        'Duration must be between 30 and 120 minutes in 15-minute increments.';
    }
  }

  return errors;
}

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = sessionStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        return { ...EMPTY_PROFILE, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage read issues
    }
    return EMPTY_PROFILE;
  });

  const [workoutPlan, setWorkoutPlan] = useState<WorkoutPlan | null>(() => {
    try {
      const saved = sessionStorage.getItem(PLAN_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // Ignore storage read issues
    }
    return null;
  });

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isModifyingPlan, setIsModifyingPlan] = useState(false);
  const [assessment, setAssessment] = useState<ScheduleValidationResult | null>(null);

  const [replaceTarget, setReplaceTarget] = useState<{
    day: TrainingDay;
    exerciseIndex: number;
    exercise: Exercise;
  } | null>(null);
  const [isReplacingExercise, setIsReplacingExercise] = useState(false);
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const [recentlyReplacedId, setRecentlyReplacedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage write issues
    }
  }, [profile]);

  useEffect(() => {
    try {
      if (workoutPlan) {
        sessionStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(workoutPlan));
      } else {
        sessionStorage.removeItem(PLAN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage write issues
    }
  }, [workoutPlan]);

  const handleProfileChange = (updated: UserProfile) => {
    setProfile(updated);
    setApiError(null);
    // Clear field errors as the user edits
    if (Object.keys(errors).length > 0) {
      setErrors(validateProfileClient(updated));
    }
  };

  const generatePlanWithProfile = async (targetProfile: UserProfile) => {
    setIsGenerating(true);
    setApiError(null);
    try {
      const response = await fetch('/api/workout/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(targetProfile),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors);
        }
        throw new Error(data.error || 'Failed to generate workout plan.');
      }
      setWorkoutPlan(data);
      setAssessment(null);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to generate workout plan.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateClick = async () => {
    const clientErrors = validateProfileClient(profile);
    setErrors(clientErrors);
    setApiError(null);

    if (Object.keys(clientErrors).length > 0) {
      return;
    }

    setIsValidating(true);
    try {
      const response = await fetch('/api/workout/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors);
        }
        throw new Error(data.error || 'Failed to validate workout schedule.');
      }

      const validationResult = data as ScheduleValidationResult;
      if (!validationResult.isRealistic) {
        setAssessment(validationResult);
        setIsValidating(false);
        return;
      }

      setIsValidating(false);
      await generatePlanWithProfile(profile);
    } catch (err) {
      setIsValidating(false);
      setApiError(err instanceof Error ? err.message : 'Unable to validate workout schedule.');
    }
  };

  const handleApplySuggestedSchedule = async () => {
    if (!assessment) return;
    const adjustedProfile: UserProfile = {
      ...profile,
      trainingFrequency: assessment.suggestedFrequency,
      workoutDuration: assessment.suggestedDuration,
    };
    setProfile(adjustedProfile);
    setErrors({});
    await generatePlanWithProfile(adjustedProfile);
  };

  const handleConfirmCurrentSchedule = async () => {
    await generatePlanWithProfile(profile);
  };

  const handleEditManually = () => {
    setAssessment(null);
    const freqBtn = document.getElementById('frequency-label');
    freqBtn?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleReplaceExerciseConfirm = async (reason: string, preferredAlternative: string) => {
    if (!replaceTarget || !workoutPlan) return;
    setIsReplacingExercise(true);
    setReplaceError(null);

    try {
      const response = await fetch('/api/workout/replace-exercise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          currentPlan: workoutPlan,
          dayNumber: replaceTarget.day.dayNumber,
          exerciseIndex: replaceTarget.exerciseIndex,
          reason,
          preferredAlternative,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to replace exercise.');
      }

      const updatedPlan = data.plan as WorkoutPlan;
      const updatedId =
        updatedPlan.trainingDays.find((d) => d.dayNumber === replaceTarget.day.dayNumber)
          ?.exercises[replaceTarget.exerciseIndex]?.id ?? null;

      setWorkoutPlan(updatedPlan);
      setReplaceTarget(null);
      setRecentlyReplacedId(updatedId);
      setTimeout(() => setRecentlyReplacedId(null), 5000);
    } catch (err) {
      setReplaceError(err instanceof Error ? err.message : 'Unable to replace exercise.');
    } finally {
      setIsReplacingExercise(false);
    }
  };

  const handleModifyPlan = async (modificationRequest: string) => {
    if (!workoutPlan) return;
    setIsModifyingPlan(true);
    setApiError(null);
    try {
      const response = await fetch('/api/workout/modify-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          currentPlan: workoutPlan,
          modificationRequest,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to modify workout plan.');
      }
      setWorkoutPlan(data);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to modify workout plan.');
    } finally {
      setIsModifyingPlan(false);
    }
  };

  const handleResetSession = () => {
    setProfile(EMPTY_PROFILE);
    setWorkoutPlan(null);
    setErrors({});
    setApiError(null);
    setAssessment(null);
  };

  const handleDownloadPdf = () => {
    if (!workoutPlan) return;
    exportWorkoutPlanPdf(profile, workoutPlan);
  };

  const handleFocusForm = () => {
    document.getElementById('age-input')?.focus();
    document.getElementById('profile-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const isBusy = isValidating || isGenerating;
  const submitLabel = isValidating
    ? 'Validating Schedule...'
    : isGenerating
    ? 'Generating Workout Plan...'
    : workoutPlan
    ? 'Regenerate Workout Plan'
    : 'Generate Workout Plan';

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        hasPlan={Boolean(workoutPlan)}
        onDownloadPdf={handleDownloadPdf}
        onFocusForm={handleFocusForm}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 max-w-3xl">
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            Build a Realistic Weekly Gym Routine
          </h1>
          <p className="text-base text-slate-600 mt-2 leading-relaxed">
            Enter your training background, equipment access, and weekly availability to generate a structured workout schedule tailored to your goals.
          </p>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-sm text-red-800"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to complete request</p>
              <p className="mt-0.5 text-red-700">{apiError}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Panel: User Profile Input Form */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <ProfileForm
              profile={profile}
              errors={errors}
              isSubmitting={isBusy}
              submitLabel={submitLabel}
              hasPlan={Boolean(workoutPlan)}
              onChange={handleProfileChange}
              onSubmit={handleGenerateClick}
              onReset={handleResetSession}
            />
          </div>

          {/* Right Workspace: Schedule Display, Modifications & Guidance */}
          <div className="lg:col-span-8 space-y-6">
            {isGenerating ? (
              <div
                aria-busy="true"
                aria-label="Generating workout plan"
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
              >
                <div className="space-y-2 animate-pulse">
                  <div className="h-3 w-36 bg-slate-200 rounded" />
                  <div className="h-7 w-72 bg-slate-200 rounded" />
                  <div className="h-4 w-full max-w-xl bg-slate-100 rounded" />
                </div>
                <div className="grid grid-cols-7 gap-2 animate-pulse">
                  {Array.from({ length: 7 }).map((_, i) => (
                    <div key={i} className="h-16 bg-slate-100 rounded-lg" />
                  ))}
                </div>
                <div className="border border-slate-200 rounded-xl overflow-hidden animate-pulse">
                  <div className="h-14 bg-slate-100 border-b border-slate-200" />
                  <div className="divide-y divide-slate-100">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="h-12 px-6 flex items-center justify-between gap-4">
                        <div className="h-4 w-44 bg-slate-100 rounded" />
                        <div className="h-4 w-28 bg-slate-100 rounded" />
                        <div className="h-4 w-16 bg-slate-100 rounded" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : workoutPlan ? (
              <>
                <WorkoutPlanView
                  plan={workoutPlan}
                  isModifyingPlan={isModifyingPlan}
                  recentlyReplacedId={recentlyReplacedId}
                  onReplaceExercise={(day, exerciseIndex, exercise) => {
                    setReplaceError(null);
                    setReplaceTarget({ day, exerciseIndex, exercise });
                  }}
                  onModifyPlan={handleModifyPlan}
                  onDownloadPdf={handleDownloadPdf}
                />
                <WorkoutGuidance
                  tips={workoutPlan.workoutTips}
                  disclaimer={workoutPlan.disclaimer}
                />
              </>
            ) : (
              <section
                id="weekly-schedule"
                className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10"
              >
                <div className="max-w-xl">
                  <h2 className="text-xl font-semibold text-slate-900">
                    Your Weekly Plan Appears Here
                  </h2>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Fill out your training profile on the left and click Generate Workout Plan. Your schedule is checked for realistic recovery and session timing before any exercises are assigned.
                  </p>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="flex items-start gap-3">
                    <CalendarCheck2
                      className="w-5 h-5 text-orange-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Schedule Realism Check
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Weekly frequency and session length are evaluated against your experience level before generating.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Dumbbell
                      className="w-5 h-5 text-orange-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Equipment-Matched Exercises
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Every movement, set count, rep range, and rest period respects your equipment and available minutes.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <RefreshCw
                      className="w-5 h-5 text-orange-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Targeted Exercise Swaps
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Replace any single exercise with a custom reason or preferred alternative while keeping the rest intact.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <FileText
                      className="w-5 h-5 text-orange-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Formatted PDF Export
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Download your updated profile, full weekly tables, and personalized workout tips in one clean document.
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <span>Gym Workout Generator</span>
          <span>
            Provides general fitness guidance only; does not replace qualified personal trainers or healthcare professionals.
          </span>
        </div>
      </footer>

      {assessment && (
        <ScheduleAssessmentModal
          assessment={assessment}
          profile={profile}
          isGenerating={isGenerating}
          onApplySuggested={handleApplySuggestedSchedule}
          onConfirmCurrent={handleConfirmCurrentSchedule}
          onEditManually={handleEditManually}
        />
      )}

      {replaceTarget && (
        <ReplaceExerciseModal
          day={replaceTarget.day}
          exercise={replaceTarget.exercise}
          isSubmitting={isReplacingExercise}
          error={replaceError}
          onConfirm={handleReplaceExerciseConfirm}
          onClose={() => {
            if (!isReplacingExercise) setReplaceTarget(null);
          }}
        />
      )}
    </div>
  );
}

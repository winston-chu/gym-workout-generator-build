export type TrainingExperience = 'Beginner' | 'Intermediate' | 'Advanced';

export type EquipmentOption =
  | 'Commercial gym'
  | 'Dumbbells only'
  | 'Barbells and dumbbells'
  | 'Machines only'
  | 'Bodyweight only'
  | 'Custom equipment';

export interface UserProfile {
  age: number | '';
  fitnessGoal: string;
  trainingExperience: TrainingExperience | '';
  availableEquipment: EquipmentOption | '';
  customEquipment: string;
  trainingFrequency: number | '';
  workoutDuration: number | '';
  additionalDetails: string;
}

export interface ValidationErrors {
  age?: string;
  fitnessGoal?: string;
  trainingExperience?: string;
  availableEquipment?: string;
  customEquipment?: string;
  trainingFrequency?: string;
  workoutDuration?: string;
}

export interface ScheduleValidationResult {
  isRealistic: boolean;
  severity: 'realistic' | 'caution' | 'unsafe';
  headline: string;
  concerns: string[];
  suggestedFrequency: number;
  suggestedDuration: number;
  suggestionSummary: string;
}

export interface Exercise {
  id: string;
  name: string;
  targetedMuscles: string;
  sets: number;
  reps: string;
  restPeriod: string;
  notes?: string;
}

export interface WeeklyScheduleDay {
  dayName: string;
  isTrainingDay: boolean;
  sessionTitle: string;
  trainingDayNumber?: number;
}

export interface TrainingDay {
  dayNumber: number;
  dayName: string;
  focus: string;
  estimatedDurationMinutes: number;
  exercises: Exercise[];
}

export interface WorkoutPlan {
  recommendedSplit: string;
  splitRationale: string;
  weeklySchedule: WeeklyScheduleDay[];
  trainingDays: TrainingDay[];
  workoutTips: string[];
  disclaimer: string;
}

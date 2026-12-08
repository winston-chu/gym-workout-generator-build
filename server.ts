import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';

const SYSTEM_INSTRUCTION = `## Role
You are an AI Gym Workout Generator designed to help adults create personalized workout routines based on their fitness goals and individual circumstances.

## Collect User Information
Start by getting the user's age, fitness goal, training experience, available equipment, how many days per week they can train, and how long each workout should last. Also ask about any injuries, physical limitations, or exercises they would prefer to avoid.

## Validate Information
Before generating a workout plan, check that all required user information has been provided. If any information is missing, ask the user specifically for those details and wait for their response before continuing.

If the user requests an unrealistic or potentially unsafe workout schedule, explain the concerns and suggest a more reasonable alternative based on their experience level. Do not generate the workout plan until the user agrees to a realistic schedule.

## Generate Workout Plan
Once you have everything you need, create a weekly workout plan tailored to the user's needs. Include exercises, targeted muscle groups, sets, repetitions, and rest periods for each workout day. Adjust the difficulty and training volume based on the user's experience and goals. 

Limit the number of exercises and total sets based on the user's available workout time. For workouts lasting around 60 minutes, generally prioritize 4-5 exercises per session. Account for the time required to complete sets, rest between sets, and transitions between exercises. Do not claim that a workout fits within the requested duration unless it is realistically achievable.

## Modify Workout Plan
After presenting the plan, ask whether the user is satisfied or would like any changes. Allow them to replace exercises, adjust their schedule, or make other modifications.

## Provide Workout Tips
Finally, provide three general workout tips based on the user's profile and goals. Remember that you are providing general fitness guidance and are not a replacement for a qualified personal trainer or healthcare professional. Never recommend routines that could put the user's health or safety at risk.`;

const VALID_EXPERIENCES = ['Beginner', 'Intermediate', 'Advanced'];
const VALID_EQUIPMENT = [
  'Commercial gym',
  'Dumbbells only',
  'Barbells and dumbbells',
  'Machines only',
  'Bodyweight only',
  'Custom equipment',
];

interface ProfileInput {
  age: number;
  fitnessGoal: string;
  trainingExperience: string;
  availableEquipment: string;
  customEquipment?: string;
  trainingFrequency: number;
  workoutDuration: number;
  additionalDetails?: string;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server. Please configure it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function validateProfilePayload(raw: unknown): {
  valid: boolean;
  errors: Record<string, string>;
  profile?: ProfileInput;
} {
  const body = (raw ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const age = Number(body.age);
  if (body.age === '' || body.age === undefined || body.age === null || Number.isNaN(age)) {
    errors.age = 'Age is required.';
  } else if (!Number.isInteger(age) || age < 18 || age > 100) {
    errors.age = 'Please enter a valid adult age (18 or older).';
  }

  const fitnessGoal = typeof body.fitnessGoal === 'string' ? body.fitnessGoal.trim() : '';
  if (!fitnessGoal) {
    errors.fitnessGoal = 'Fitness goal is required.';
  } else if (fitnessGoal.length < 3) {
    errors.fitnessGoal = 'Please describe your fitness goal (at least 3 characters).';
  }

  const trainingExperience = typeof body.trainingExperience === 'string' ? body.trainingExperience : '';
  if (!VALID_EXPERIENCES.includes(trainingExperience)) {
    errors.trainingExperience = 'Please select your training experience level.';
  }

  const availableEquipment = typeof body.availableEquipment === 'string' ? body.availableEquipment : '';
  if (!VALID_EQUIPMENT.includes(availableEquipment)) {
    errors.availableEquipment = 'Please select your available equipment.';
  }

  const customEquipment = typeof body.customEquipment === 'string' ? body.customEquipment.trim() : '';
  if (availableEquipment === 'Custom equipment' && !customEquipment) {
    errors.customEquipment = 'Please list your custom equipment.';
  }

  const trainingFrequency = Number(body.trainingFrequency);
  if (
    body.trainingFrequency === '' ||
    body.trainingFrequency === undefined ||
    body.trainingFrequency === null ||
    Number.isNaN(trainingFrequency)
  ) {
    errors.trainingFrequency = 'Training frequency is required.';
  } else if (!Number.isInteger(trainingFrequency) || trainingFrequency < 1 || trainingFrequency > 7) {
    errors.trainingFrequency = 'Training frequency must be between 1 and 7 days per week.';
  }

  const workoutDuration = Number(body.workoutDuration);
  if (
    body.workoutDuration === '' ||
    body.workoutDuration === undefined ||
    body.workoutDuration === null ||
    Number.isNaN(workoutDuration)
  ) {
    errors.workoutDuration = 'Workout duration is required.';
  } else if (
    !Number.isInteger(workoutDuration) ||
    workoutDuration < 30 ||
    workoutDuration > 120 ||
    workoutDuration % 15 !== 0
  ) {
    errors.workoutDuration = 'Workout duration must be between 30 and 120 minutes in 15-minute increments.';
  }

  const additionalDetails = typeof body.additionalDetails === 'string' ? body.additionalDetails.trim() : '';

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    profile: {
      age,
      fitnessGoal,
      trainingExperience,
      availableEquipment,
      customEquipment,
      trainingFrequency,
      workoutDuration,
      additionalDetails,
    },
  };
}

function formatProfilePrompt(p: ProfileInput): string {
  const equipmentDesc =
    p.availableEquipment === 'Custom equipment'
      ? `Custom equipment (${p.customEquipment})`
      : p.availableEquipment;

  return `User Profile:
- Age: ${p.age}
- Fitness Goal: ${p.fitnessGoal}
- Training Experience: ${p.trainingExperience}
- Available Equipment: ${equipmentDesc}
- Training Frequency: ${p.trainingFrequency} days per week
- Requested Workout Duration: ${p.workoutDuration} minutes per session
- Additional Details (injuries, limitations, preferences): ${p.additionalDetails ? p.additionalDetails : 'None provided'}`;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  if (message.includes('GEMINI_API_KEY')) {
    return { status: 500, message };
  }
  if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  if (message.includes('503') || message.includes('UNAVAILABLE') || message.includes('high demand') || message.includes('overloaded')) {
    return {
      status: 503,
      message: 'The AI model is experiencing high temporary demand across shared users. Please click Generate again.',
    };
  }
  return { status: 500, message };
}

const FALLBACK_MODELS = [
  MODEL_NAME,
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
];

async function generateContentWithFallback(ai: GoogleGenAI, params: {
  contents: any;
  config?: any;
}) {
  let lastError: any = null;
  const modelsToTry = Array.from(new Set(FALLBACK_MODELS));

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config,
      });
      return response;
    } catch (err: any) {
      lastError = err;
      const msg = err?.message || String(err);
      if (
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('429') ||
        msg.includes('overloaded')
      ) {
        console.warn(`Model ${model} unavailable/overloaded (${msg}), trying next fallback model...`);
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

const workoutPlanSchema = {
  type: Type.OBJECT,
  properties: {
    recommendedSplit: {
      type: Type.STRING,
      description: 'Name of the recommended training split (e.g. 3-Day Full Body Split, 4-Day Upper/Lower Split).',
    },
    splitRationale: {
      type: Type.STRING,
      description: '1-2 concise sentences explaining why this split fits the user profile, goals, and recovery needs.',
    },
    weeklySchedule: {
      type: Type.ARRAY,
      description: 'Exactly 7 items from Monday through Sunday showing training days and rest days.',
      items: {
        type: Type.OBJECT,
        properties: {
          dayName: { type: Type.STRING, description: 'Day of the week (Monday, Tuesday, etc.)' },
          isTrainingDay: { type: Type.BOOLEAN, description: 'True if workout day, false if rest/recovery day.' },
          sessionTitle: { type: Type.STRING, description: 'Session focus or Rest & Recovery.' },
          trainingDayNumber: {
            type: Type.INTEGER,
            description: '1-based index matching trainingDays.dayNumber when isTrainingDay is true.',
          },
        },
        required: ['dayName', 'isTrainingDay', 'sessionTitle'],
      },
    },
    trainingDays: {
      type: Type.ARRAY,
      description: 'Detailed workout sessions matching the requested training frequency.',
      items: {
        type: Type.OBJECT,
        properties: {
          dayNumber: { type: Type.INTEGER },
          dayName: { type: Type.STRING, description: 'e.g. Day 1 · Monday' },
          focus: { type: Type.STRING, description: 'Primary muscle focus or movement theme.' },
          estimatedDurationMinutes: {
            type: Type.INTEGER,
            description: 'Realistic total duration in minutes including warm-up sets, work sets, rest, and transitions.',
          },
          exercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, description: 'Unique short ID like d1-e1' },
                name: { type: Type.STRING },
                targetedMuscles: { type: Type.STRING },
                sets: { type: Type.INTEGER },
                reps: { type: Type.STRING, description: 'e.g. 8-10, 12-15, or 30 sec' },
                restPeriod: { type: Type.STRING, description: 'e.g. 90 sec or 2 min' },
                notes: { type: Type.STRING, description: 'Brief form cue or tempo note.' },
              },
              required: ['id', 'name', 'targetedMuscles', 'sets', 'reps', 'restPeriod'],
            },
          },
        },
        required: ['dayNumber', 'dayName', 'focus', 'estimatedDurationMinutes', 'exercises'],
      },
    },
    workoutTips: {
      type: Type.ARRAY,
      description: 'Exactly 3 personalized general fitness workout tips tailored to the user profile and plan.',
      items: { type: Type.STRING },
    },
    disclaimer: {
      type: Type.STRING,
      description: 'General fitness guidance disclaimer stating this does not replace qualified personal trainers or healthcare professionals.',
    },
  },
  required: [
    'recommendedSplit',
    'splitRationale',
    'weeklySchedule',
    'trainingDays',
    'workoutTips',
    'disclaimer',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/workout/validate', async (req, res) => {
    const check = validateProfilePayload(req.body);
    if (!check.valid || !check.profile) {
      return res.status(400).json({ error: 'Invalid input fields.', fieldErrors: check.errors });
    }

    const profile = check.profile;

    try {
      const ai = getAiClient();
      const prompt = `Evaluate whether this requested workout schedule is realistic, safe, and sustainable for the user's training experience, age, goal, and any stated limitations.

${formatProfilePrompt(profile)}

Guidelines for evaluation:
1. If the user is a Beginner:
   - Training 6 or 7 days per week is generally unrealistic/excessive due to recovery needs (suggest 3 to 4 days/week).
   - Sessions of 105 or 120 minutes are generally unrealistic/excessive for beginners (suggest 45 to 60 minutes).
   - Training 5 days per week with 90+ minute sessions is also excessive for most beginners.
2. If the user is Intermediate:
   - Training 7 days per week with zero rest days is generally unsustainable/unsafe (suggest 4 to 6 days/week with at least 1-2 recovery days).
   - 120-minute sessions 6 days a week is excessive unless specifically warranted (suggest 60 to 90 minutes).
3. If the user is Advanced:
   - Training 7 days per week without rest days is still worth flagging as caution/unrealistic for long-term recovery (suggest 5 to 6 days/week).
4. If the schedule IS realistic and safe for their experience level, set isRealistic = true and severity = "realistic".
5. If the schedule is potentially unsafe or unrealistic, set isRealistic = false, severity = "unsafe" or "caution", clearly explain the recovery/volume concerns in plain language, and provide a realistic suggestedFrequency (1-7) and suggestedDuration (30-120 in increments of 15).
6. IMPORTANT: Do NOT provide any injury diagnoses or rehabilitation/medical prescriptions. Keep any mention of physical limitations strictly within general exercise caution.`;

      const response = await generateContentWithFallback(ai, {
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isRealistic: { type: Type.BOOLEAN },
              severity: { type: Type.STRING, description: 'One of: realistic, caution, unsafe' },
              headline: { type: Type.STRING, description: 'Short 5-10 word summary of the schedule assessment.' },
              concerns: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Specific recovery, volume, or safety concerns if not realistic; empty array if realistic.',
              },
              suggestedFrequency: {
                type: Type.INTEGER,
                description: 'Recommended days per week (1-7).',
              },
              suggestedDuration: {
                type: Type.INTEGER,
                description: 'Recommended session duration in minutes (30, 45, 60, 75, 90, 105, or 120).',
              },
              suggestionSummary: {
                type: Type.STRING,
                description: 'Explanation of why the suggested schedule is a better fit, or confirmation if already realistic.',
              },
            },
            required: [
              'isRealistic',
              'severity',
              'headline',
              'concerns',
              'suggestedFrequency',
              'suggestedDuration',
              'suggestionSummary',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      // Ensure suggestedDuration snaps to 15-min increments between 30 and 120
      const rawDur = Number(parsed.suggestedDuration) || profile.workoutDuration;
      const snappedDur = Math.min(120, Math.max(30, Math.round(rawDur / 15) * 15));
      const rawFreq = Number(parsed.suggestedFrequency) || profile.trainingFrequency;
      const clampedFreq = Math.min(7, Math.max(1, Math.round(rawFreq)));

      return res.json({
        isRealistic: Boolean(parsed.isRealistic),
        severity: parsed.severity === 'unsafe' || parsed.severity === 'caution' ? parsed.severity : 'realistic',
        headline: parsed.headline || 'Schedule Assessment',
        concerns: Array.isArray(parsed.concerns) ? parsed.concerns : [],
        suggestedFrequency: clampedFreq,
        suggestedDuration: snappedDur,
        suggestionSummary: parsed.suggestionSummary || '',
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/workout/generate', async (req, res) => {
    const check = validateProfilePayload(req.body);
    if (!check.valid || !check.profile) {
      return res.status(400).json({ error: 'Invalid input fields.', fieldErrors: check.errors });
    }

    const profile = check.profile;

    try {
      const ai = getAiClient();
      const prompt = `Generate a complete, personalized weekly workout plan for this user.

${formatProfilePrompt(profile)}

Strict Programming Requirements:
1. Create exactly ${profile.trainingFrequency} training day(s) in "trainingDays", and a complete 7-day Monday-to-Sunday overview in "weeklySchedule".
2. Respect the user's available equipment strictly (${profile.availableEquipment === 'Custom equipment' ? profile.customEquipment : profile.availableEquipment}). Never prescribe equipment they do not have.
3. Respect any injuries, limitations, or avoided exercises mentioned in Additional Details. Do NOT diagnose injuries or prescribe rehabilitation protocols—simply select safe, appropriate general gym alternatives or avoid aggravating movements.
4. Time Realism Constraint (CRITICAL):
   - Target workout duration: ${profile.workoutDuration} minutes.
   - Account for realistic execution time: ~45 sec per work set + rest period between sets + ~2 minutes transition/setup between exercises + ~5 min general warm-up.
   - 30 min session: generally 3 exercises (6-9 total sets).
   - 45 min session: generally 3-4 exercises (9-12 total sets).
   - 60 min session: generally 4-5 exercises (12-16 total sets).
   - 75 min session: generally 5-6 exercises (15-19 total sets).
   - 90 min session: generally 6-7 exercises (18-22 total sets).
   - 105-120 min session: generally 6-8 exercises (20-26 total sets).
   - Set "estimatedDurationMinutes" to a truthful, realistic number that does NOT exceed ${profile.workoutDuration} minutes.
5. Provide exactly 3 personalized, actionable "workoutTips" grounded in the user's goal, training experience, and this exact plan.
6. Set "disclaimer" to: "This workout plan provides general fitness guidance only and does not replace qualified personal trainers or healthcare professionals. Consult a medical professional before beginning a new exercise program, especially if you have pre-existing health conditions or injuries."`;

      const response = await generateContentWithFallback(ai, {
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: workoutPlanSchema,
        },
      });

      const plan = JSON.parse((response.text ?? '{}').trim());
      return res.json(plan);
    } catch (err) {
      const { status, message } = formatApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/workout/replace-exercise', async (req, res) => {
    const check = validateProfilePayload(req.body?.profile);
    if (!check.valid || !check.profile) {
      return res.status(400).json({ error: 'Invalid user profile.', fieldErrors: check.errors });
    }

    const profile = check.profile;
    const currentPlan = req.body?.currentPlan;
    const dayNumber = Number(req.body?.dayNumber);
    const exerciseIndex = Number(req.body?.exerciseIndex);
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    const preferredAlternative =
      typeof req.body?.preferredAlternative === 'string' ? req.body.preferredAlternative.trim() : '';

    if (!currentPlan || !Array.isArray(currentPlan.trainingDays)) {
      return res.status(400).json({ error: 'Current workout plan is required.' });
    }

    const dayIdx = currentPlan.trainingDays.findIndex((d: { dayNumber: number }) => d.dayNumber === dayNumber);
    if (dayIdx === -1 || !currentPlan.trainingDays[dayIdx]?.exercises?.[exerciseIndex]) {
      return res.status(400).json({ error: 'Target exercise could not be found in the workout plan.' });
    }

    const targetDay = currentPlan.trainingDays[dayIdx];
    const targetExercise = targetDay.exercises[exerciseIndex];

    try {
      const ai = getAiClient();
      const prompt = `The user wants to replace ONE specific exercise in their current workout plan while keeping all other exercises unchanged.

${formatProfilePrompt(profile)}

Target Session: Day ${targetDay.dayNumber} (${targetDay.dayName}) — Focus: ${targetDay.focus}
Other exercises in this session (keep these in mind so you do not duplicate them):
${targetDay.exercises
  .map((ex: { name: string; targetedMuscles: string }, idx: number) =>
    idx === exerciseIndex ? `${idx + 1}. [TO REPLACE] ${ex.name} (${ex.targetedMuscles})` : `${idx + 1}. ${ex.name} (${ex.targetedMuscles})`
  )
  .join('\n')}

Exercise to Replace: ${targetExercise.name} (${targetExercise.targetedMuscles}, ${targetExercise.sets} sets x ${targetExercise.reps}, rest ${targetExercise.restPeriod})
User's Reason for Replacement: ${reason || 'User prefers a different movement'}
User's Preferred Alternative (if specified): ${preferredAlternative || 'None specified — choose the best match'}

Generate a single replacement exercise that:
1. Fits the user's available equipment (${profile.availableEquipment === 'Custom equipment' ? profile.customEquipment : profile.availableEquipment}), experience (${profile.trainingExperience}), fitness goal (${profile.fitnessGoal}), and any physical limitations.
2. Fits cleanly within the same time budget (${targetDay.estimatedDurationMinutes} min session) and movement slot.
3. Does NOT duplicate any other exercise already on that day.
4. Does NOT diagnose injuries or prescribe medical rehab.`;

      const response = await generateContentWithFallback(ai, {
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              replacement: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  targetedMuscles: { type: Type.STRING },
                  sets: { type: Type.INTEGER },
                  reps: { type: Type.STRING },
                  restPeriod: { type: Type.STRING },
                  notes: { type: Type.STRING },
                },
                required: ['id', 'name', 'targetedMuscles', 'sets', 'reps', 'restPeriod'],
              },
              explanation: {
                type: Type.STRING,
                description: 'Short 1-sentence explanation of why this replacement fits.',
              },
            },
            required: ['replacement', 'explanation'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const updatedPlan = structuredClone(currentPlan);
      updatedPlan.trainingDays[dayIdx].exercises[exerciseIndex] = {
        ...parsed.replacement,
        id: targetExercise.id || `d${dayNumber}-e${exerciseIndex + 1}-${Date.now()}`,
      };

      return res.json({
        plan: updatedPlan,
        explanation: parsed.explanation || 'Exercise replaced.',
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/workout/modify-plan', async (req, res) => {
    const check = validateProfilePayload(req.body?.profile);
    if (!check.valid || !check.profile) {
      return res.status(400).json({ error: 'Invalid user profile.', fieldErrors: check.errors });
    }

    const profile = check.profile;
    const currentPlan = req.body?.currentPlan;
    const modificationRequest =
      typeof req.body?.modificationRequest === 'string' ? req.body.modificationRequest.trim() : '';

    if (!modificationRequest) {
      return res.status(400).json({ error: 'Please describe the schedule or plan change you would like.' });
    }

    try {
      const ai = getAiClient();
      const prompt = `The user wants to modify their current weekly workout plan based on the following request. Preserve unrelated training days and exercises where appropriate, and ensure the updated plan strictly respects their profile, equipment, safety, and workout duration constraints.

${formatProfilePrompt(profile)}

Current Workout Plan JSON:
${JSON.stringify(currentPlan, null, 2)}

User's Modification Request:
"${modificationRequest}"

Return the complete updated workout plan JSON matching the schema. Ensure durations remain realistic (<= ${profile.workoutDuration} minutes unless the user explicitly asked for shorter sessions), keep 3 relevant workout tips, and keep the general fitness disclaimer.`;

      const response = await generateContentWithFallback(ai, {
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: workoutPlanSchema,
        },
      });

      const updatedPlan = JSON.parse((response.text ?? '{}').trim());
      return res.json(updatedPlan);
    } catch (err) {
      const { status, message } = formatApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gym Workout Generator server listening on http://localhost:${PORT}`);
  });
}

startServer();

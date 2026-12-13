export type Plan = {
  id: string;
  label: string;
  fastHours: number;
  description: string;
};

/** Ordered from gentlest to most demanding. */
export const PLANS: Plan[] = [
  { id: '12:12', label: '12:12', fastHours: 12, description: 'Gentle start' },
  { id: '14:10', label: '14:10', fastHours: 14, description: 'Beginner friendly' },
  { id: '16:8', label: '16:8', fastHours: 16, description: 'Most popular' },
  { id: '18:6', label: '18:6', fastHours: 18, description: 'Intermediate' },
  { id: '20:4', label: '20:4', fastHours: 20, description: 'Advanced' },
  { id: '23:1', label: 'OMAD', fastHours: 23, description: 'One meal a day' },
];

export const CUSTOM_PLAN_ID = 'custom';
export const CUSTOM_MIN_HOURS = 1;
export const CUSTOM_MAX_HOURS = 72;

export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type Goal = 'weight' | 'health' | 'energy' | 'routine';

export type Profile = {
  experience: Experience;
  goal: Goal;
  /** When the person usually finishes their last meal, minutes after midnight. */
  lastMealMinutes: number;
};

export const EXPERIENCE_OPTIONS: { id: Experience; label: string; hint: string }[] = [
  { id: 'beginner', label: 'New to fasting', hint: 'Never or rarely fasted' },
  { id: 'intermediate', label: 'Some experience', hint: 'Fasted 12–16h before' },
  { id: 'advanced', label: 'Experienced', hint: 'Regularly fast 16h+' },
];

export const GOAL_OPTIONS: { id: Goal; label: string }[] = [
  { id: 'weight', label: 'Weight management' },
  { id: 'health', label: 'Metabolic health' },
  { id: 'energy', label: 'Energy & focus' },
  { id: 'routine', label: 'Simple eating routine' },
];

/** Picks a plan from experience, nudged by goal. Only uses the 12–20h plans. */
export function recommendPlan(experience: Experience, goal: Goal): Plan {
  const base: Record<Experience, number> = { beginner: 0, intermediate: 2, advanced: 3 };
  const nudge: Record<Goal, number> = { weight: 1, health: 0, energy: 0, routine: -1 };
  const index = Math.min(4, Math.max(0, base[experience] + nudge[goal]));
  return PLANS[index];
}

export function eatingWindowHours(fastHours: number): number | null {
  return fastHours < 24 ? 24 - fastHours : null;
}

/** Rough description of what tends to happen at each point of a fast. */
export function fastingPhase(elapsedHours: number): { title: string; detail: string } {
  if (elapsedHours < 4) return { title: 'Digesting', detail: 'Blood sugar rises, then settles.' };
  if (elapsedHours < 8) return { title: 'Blood sugar normalizing', detail: 'Insulin levels start to drop.' };
  if (elapsedHours < 12) return { title: 'Switching fuel', detail: 'Your body begins using stored glycogen.' };
  if (elapsedHours < 18) return { title: 'Fat burning', detail: 'Glycogen runs low; fat use increases.' };
  if (elapsedHours < 24) return { title: 'Ketosis', detail: 'Ketone levels begin to rise.' };
  return { title: 'Deep fast', detail: 'Extended fast. Listen to your body.' };
}

/**
 * Post-fast check-in: how hungry and energetic the person felt and how hard the
 * fast was, and a plan suggestion based on their recent check-ins. Pure logic.
 */
import { Experience, Plan, PLANS } from './plans';

/** 1 = barely, 2 = manageable, 3 = very hungry. */
export type Hunger = 1 | 2 | 3;
/** 1 = low, 2 = steady, 3 = great. */
export type Energy = 1 | 2 | 3;
export type Feeling = 'easy' | 'right' | 'tough';

export type CheckIn = { hunger: Hunger; energy: Energy; feeling: Feeling; at: number };

export const HUNGER_OPTIONS: { value: Hunger; label: string }[] = [
  { value: 1, label: 'Barely' },
  { value: 2, label: 'Manageable' },
  { value: 3, label: 'Very hungry' },
];
export const ENERGY_OPTIONS: { value: Energy; label: string }[] = [
  { value: 1, label: 'Low' },
  { value: 2, label: 'Steady' },
  { value: 3, label: 'Great' },
];
export const FEELING_OPTIONS: { value: Feeling; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'right', label: 'Just right' },
  { value: 'tough', label: 'Tough' },
];

type CheckedFast = { startAt: number; endAt: number; goalHours: number; checkIn?: CheckIn };

export type FastOutcome = 'struggled' | 'steady' | 'thriving';

/** A fast reached its goal if it lasted at least 90% of it (a few minutes short still counts). */
export function reachedGoal(f: CheckedFast): boolean {
  return f.endAt - f.startAt >= f.goalHours * 3600 * 1000 * 0.9;
}

export function fastOutcome(f: CheckedFast & { checkIn: CheckIn }): FastOutcome {
  const { hunger, energy, feeling } = f.checkIn;
  if (!reachedGoal(f) || feeling === 'tough' || (hunger === 3 && energy === 1)) return 'struggled';
  if (feeling === 'easy' && hunger <= 2 && energy >= 2) return 'thriving';
  return 'steady';
}

export type PlanSuggestion = {
  kind: 'easier' | 'harder' | 'stay';
  /** The plan to switch to, for easier / harder. */
  plan: Plan | null;
  title: string;
  message: string;
  /** How many recent check-ins this is based on. */
  basedOn: number;
};

/** Up to 3 recent check-ins needed to suggest a harder plan. */
const WINDOW = 3;
// Plans the suggestion moves between (OMAD is never suggested).
const LADDER = PLANS.filter((p) => p.fastHours <= 20);

/** The longest plan to suggest, by experience: new fasters stop at 16:8, others at 18:6, experienced at 20:4. */
function maxHours(experience: Experience | undefined): number {
  if (experience === 'beginner') return 16;
  if (experience === 'advanced') return 20;
  return 18;
}

/**
 * Suggests staying, easing off or stepping up, from the check-ins of recent fasts
 * at the current goal (newest first in `history`).
 * - Easier: 2 of the last 3 checked-in fasts were a struggle (ended early, felt tough,
 *   or very hungry with low energy).
 * - Harder: the last 3 all reached the goal and felt easy, without strong hunger or low energy.
 * - Otherwise stay, with a note that fits the latest fast.
 */
export function suggestPlan(
  history: CheckedFast[],
  currentGoalHours: number,
  experience?: Experience,
): PlanSuggestion | null {
  const recent = history
    .filter((f): f is CheckedFast & { checkIn: CheckIn } => !!f.checkIn && Math.abs(f.goalHours - currentGoalHours) < 0.5)
    .slice(0, WINDOW);
  if (recent.length === 0) return null;

  const outcomes = recent.map(fastOutcome);
  const struggled = outcomes.filter((o) => o === 'struggled').length;
  const easier = [...LADDER].reverse().find((p) => p.fastHours < currentGoalHours) ?? null;
  const harder = LADDER.find((p) => p.fastHours > currentGoalHours && p.fastHours <= maxHours(experience)) ?? null;
  const basedOn = recent.length;

  if (struggled >= 2) {
    if (easier) {
      return {
        kind: 'easier',
        plan: easier,
        title: `Try ${easier.label} for a while`,
        message: `${struggled} of your last ${basedOn} fasts were hard. A shorter fast is easier to keep up, and you can build back up once it feels easy.`,
        basedOn,
      };
    }
    return {
      kind: 'stay',
      plan: null,
      title: 'Go easy on yourself',
      message:
        'Your recent fasts were hard, and this is already the gentlest plan. Eat a filling meal with protein before you start, drink water, and keep busy around the hungry hours. If you often feel unwell, talk to a doctor.',
      basedOn,
    };
  }

  if (basedOn === WINDOW && outcomes.every((o) => o === 'thriving')) {
    if (harder) {
      return {
        kind: 'harder',
        plan: harder,
        title: `Ready for ${harder.label}?`,
        message: `Your last ${WINDOW} fasts felt easy and your energy was good. If you want more of a challenge, try fasting ${harder.fastHours - currentGoalHours} hour${harder.fastHours - currentGoalHours === 1 ? '' : 's'} longer.`,
        basedOn,
      };
    }
    return {
      kind: 'stay',
      plan: null,
      title: "You've got this plan down",
      message: 'Your recent fasts felt easy. Staying here is a great way to keep the habit; there is no need to go longer.',
      basedOn,
    };
  }

  const latest = outcomes[0];
  return {
    kind: 'stay',
    plan: null,
    title: latest === 'struggled' ? 'One hard fast is normal' : 'Keep going with this plan',
    message:
      latest === 'struggled'
        ? "Hunger comes in waves and usually passes in 15–20 minutes. Stick with this plan for now; we'll suggest a gentler one if it keeps being hard."
        : basedOn < WINDOW
          ? `Check in after a few more fasts and we'll tell you whether to step up or ease off.`
          : 'Your fasts are going steadily. Staying consistent matters more than fasting longer.',
    basedOn,
  };
}

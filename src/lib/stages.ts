import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type StageId = 'digesting' | 'normalizing' | 'switching' | 'fat-burning' | 'ketosis' | 'deep-fast';

export type FastingStage = {
  id: StageId;
  title: string;
  /** Hours into the fast when the stage starts. */
  fromHour: number;
  /** Hours into the fast when the next stage starts, or null for the last stage. */
  toHour: number | null;
  icon: ComponentProps<typeof Ionicons>['name'];
  /** One line shown under the stage name on the timer. */
  summary: string;
  /** What tends to happen in the body during this stage. */
  whatHappens: string;
  /** What the person may notice. */
  howYouMayFeel: string;
  tips: string[];
};

/**
 * General, simplified information about a typical fast. Timing varies a lot
 * from person to person (last meal, activity, metabolism), so the copy avoids
 * firm claims and the Learn screen says so.
 */
export const STAGES: FastingStage[] = [
  {
    id: 'digesting',
    title: 'Digesting',
    fromHour: 0,
    toHour: 4,
    icon: 'restaurant-outline',
    summary: 'Blood sugar rises, then settles.',
    whatHappens:
      'Your body is digesting your last meal. Blood sugar rises, and insulin helps move that energy into your cells or into storage.',
    howYouMayFeel: 'Usually comfortable and full. Hunger is low.',
    tips: ['Drink a glass of water to start your fast.', 'This is the easiest stage: nothing special to do.'],
  },
  {
    id: 'normalizing',
    title: 'Blood sugar normalizing',
    fromHour: 4,
    toHour: 8,
    icon: 'pulse-outline',
    summary: 'Insulin levels start to drop.',
    whatHappens:
      'Digestion winds down. Blood sugar and insulin settle back toward their usual levels, and your body starts drawing on stored energy.',
    howYouMayFeel: 'You may feel the first hunger pangs, often around your usual mealtimes.',
    tips: [
      'Hunger tends to come in waves and pass within 15–20 minutes.',
      'Water, plain tea or black coffee can help.',
    ],
  },
  {
    id: 'switching',
    title: 'Switching fuel',
    fromHour: 8,
    toHour: 12,
    icon: 'swap-horizontal-outline',
    summary: 'Your body begins using stored glycogen.',
    whatHappens:
      'With no new food coming in, your liver releases stored glycogen (a form of sugar) to keep your blood sugar steady.',
    howYouMayFeel: 'Hunger may come and go. Some people notice lower energy for a while.',
    tips: ['Keep busy: hunger is easier to ignore when you are occupied.', 'A light walk is fine.'],
  },
  {
    id: 'fat-burning',
    title: 'Fat burning',
    fromHour: 12,
    toHour: 18,
    icon: 'flame-outline',
    summary: 'Glycogen runs low; fat use increases.',
    whatHappens:
      'As glycogen stores run lower, your body relies more on fat for energy. This is the part many people fast for.',
    howYouMayFeel: 'Hunger often eases. Some people feel steadier and more focused.',
    tips: [
      'Keep drinking water through the day.',
      'If you feel dizzy, shaky or unwell, end your fast and eat something.',
    ],
  },
  {
    id: 'ketosis',
    title: 'Ketosis',
    fromHour: 18,
    toHour: 24,
    icon: 'flash-outline',
    summary: 'Ketone levels begin to rise.',
    whatHappens:
      'Your liver turns more fat into ketones, which your brain and muscles can use as fuel alongside glucose.',
    howYouMayFeel: 'Some people report clear focus; others feel tired or get headaches.',
    tips: [
      'Water matters even more now. A pinch of salt in water can help with headaches.',
      'Plan a gentle meal to break your fast.',
    ],
  },
  {
    id: 'deep-fast',
    title: 'Deep fast',
    fromHour: 24,
    toHour: null,
    icon: 'moon-outline',
    summary: 'Extended fast. Listen to your body.',
    whatHappens:
      'Beyond a full day, your body keeps running mostly on fat and ketones. Extended fasts are a bigger strain on the body.',
    howYouMayFeel: 'Energy and mood vary a lot. Feeling cold or weak can happen.',
    tips: [
      'Fasts this long are best done with advice from a healthcare professional.',
      'Break the fast slowly with a small, easy-to-digest meal.',
    ],
  },
];

export function stageAt(elapsedHours: number): FastingStage {
  return STAGES.find((s) => s.toHour === null || elapsedHours < s.toHour) ?? STAGES[STAGES.length - 1];
}

export function stageById(id: string | undefined): FastingStage | undefined {
  return STAGES.find((s) => s.id === id);
}

export function stageRange(stage: FastingStage): string {
  return stage.toHour === null ? `${stage.fromHour}h+` : `${stage.fromHour}–${stage.toHour}h`;
}

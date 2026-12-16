/**
 * Ideas for the first meal after a fast, matched to how long the fast was.
 * General guidance only: the screen shows a disclaimer.
 */
import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type FastLength = 'short' | 'standard' | 'long' | 'extended';
export type MealTag = 'vegetarian' | 'filipino' | 'quick' | 'protein';

export type FastLengthGuide = {
  id: FastLength;
  label: string;
  /** Shown as "After a <title>". */
  title: string;
  /** The first thing to do when breaking the fast. */
  firstStep: string;
  tips: string[];
  /** Extra caution, for long fasts. */
  caution?: string;
};

export type MealIdea = {
  id: string;
  name: string;
  description: string;
  /** Why it works for breaking a fast. */
  why: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  tags: MealTag[];
  /** Fast lengths it suits. */
  lengths: FastLength[];
};

export const TAG_LABELS: Record<MealTag, string> = {
  vegetarian: 'Vegetarian',
  filipino: 'Filipino',
  quick: 'Quick',
  protein: 'High protein',
};

export const FAST_LENGTHS: FastLengthGuide[] = [
  {
    id: 'short',
    label: 'Under 16h',
    title: 'shorter fast (under 16 hours)',
    firstStep: 'Your body is ready for a normal meal. Start with a glass of water.',
    tips: [
      'A balanced plate works well: protein, vegetables, and some carbs.',
      'Eat until comfortably full, not stuffed.',
    ],
  },
  {
    id: 'standard',
    label: '16–20h',
    title: '16–20 hour fast',
    firstStep: 'Drink a glass of water, then start with a moderate meal built around protein.',
    tips: [
      'Protein and fibre keep you full and steady through your eating window.',
      'Go easy on sugary drinks and sweets first; they can cause an energy crash.',
      'Eat slowly. It takes about 20 minutes to feel full.',
    ],
  },
  {
    id: 'long',
    label: '20–24h',
    title: '20–24 hour fast',
    firstStep: 'Start gently: water, then something warm and light. Have a fuller meal 30–60 minutes later.',
    tips: [
      'Soups and porridges are easy on an empty stomach.',
      'Smaller portions at first help avoid bloating and cramps.',
      'Avoid very fatty, fried or spicy food in the first meal.',
    ],
  },
  {
    id: 'extended',
    label: '24h+',
    title: 'fast over 24 hours',
    firstStep: 'Break it slowly: sip water or broth, then a small, soft meal. Build up over a few hours.',
    tips: [
      'Keep the first meal small, about half a normal portion.',
      'Stick to soft, simple food for the first few hours.',
      'Add salt to broth or food to help replace electrolytes.',
    ],
    caution:
      'After a fast of several days, eating too much too fast can be dangerous. Fasts longer than 48 hours should be done with a doctor’s guidance.',
  },
];

export const MEALS: MealIdea[] = [
  {
    id: 'tinola',
    name: 'Tinola',
    description: 'Chicken soup with ginger, green papaya or sayote, and malunggay leaves.',
    why: 'Warm broth and lean protein are gentle on the stomach, and ginger helps digestion.',
    icon: 'restaurant-outline',
    tags: ['filipino', 'protein'],
    lengths: ['standard', 'long', 'extended'],
  },
  {
    id: 'arroz-caldo',
    name: 'Arroz caldo',
    description: 'Rice porridge with chicken, ginger and garlic, topped with a boiled egg.',
    why: 'Soft, warm and easy to digest, with protein from the chicken and egg.',
    icon: 'cafe-outline',
    tags: ['filipino', 'protein'],
    lengths: ['standard', 'long', 'extended'],
  },
  {
    id: 'lugaw',
    name: 'Lugaw with egg',
    description: 'Plain rice porridge with ginger, a boiled egg, and a little salt (or patis, if you eat fish).',
    why: 'One of the gentlest ways to start eating again; the salt helps after a long fast.',
    icon: 'cafe-outline',
    tags: ['filipino', 'vegetarian'],
    lengths: ['long', 'extended'],
  },
  {
    id: 'broth',
    name: 'Broth, then a small meal',
    description: 'A cup of bone or vegetable broth, followed 30 minutes later by a small plate of protein and vegetables.',
    why: 'Eases your digestion back in and replaces salt and fluids first.',
    icon: 'water-outline',
    tags: ['quick'],
    lengths: ['long', 'extended'],
  },
  {
    id: 'monggo',
    name: 'Ginisang monggo',
    description: 'Mung bean stew with garlic, onion, tomato and leafy greens. Leave out the pork for a vegetarian version.',
    why: 'Plant protein and fibre that keep you full for hours.',
    icon: 'leaf-outline',
    tags: ['filipino', 'vegetarian', 'protein'],
    lengths: ['standard', 'long'],
  },
  {
    id: 'inihaw',
    name: 'Inihaw na isda',
    description: 'Grilled fish with rice, steamed vegetables, and a tomato-onion side.',
    why: 'Lean protein with healthy fats, not heavy or greasy.',
    icon: 'fish-outline',
    tags: ['filipino', 'protein'],
    lengths: ['short', 'standard'],
  },
  {
    id: 'soft-eggs',
    name: 'Soft eggs and avocado',
    description: 'Two soft-boiled or scrambled eggs with half an avocado.',
    why: 'Small, soft and filling: protein and healthy fat without a sugar spike.',
    icon: 'egg-outline',
    tags: ['vegetarian', 'quick', 'protein'],
    lengths: ['standard', 'long', 'extended'],
  },
  {
    id: 'yogurt',
    name: 'Yogurt, berries and nuts',
    description: 'Plain or Greek yogurt with fruit and a handful of nuts or seeds.',
    why: 'Protein plus fibre, ready in a minute; yogurt is easy on the stomach.',
    icon: 'nutrition-outline',
    tags: ['vegetarian', 'quick', 'protein'],
    lengths: ['short', 'standard', 'long'],
  },
  {
    id: 'oats',
    name: 'Oatmeal with banana',
    description: 'Oats cooked in milk or water with banana and a spoon of peanut butter.',
    why: 'Slow-release carbs and potassium; soft and warm.',
    icon: 'cafe-outline',
    tags: ['vegetarian', 'quick'],
    lengths: ['short', 'standard', 'long'],
  },
  {
    id: 'smoothie',
    name: 'Banana smoothie',
    description: 'Banana, milk or yogurt, oats and peanut butter, blended.',
    why: 'Easy to take in small sips if you are not ready for solid food.',
    icon: 'beer-outline',
    tags: ['vegetarian', 'quick'],
    lengths: ['short', 'standard', 'long'],
  },
  {
    id: 'tofu',
    name: 'Tofu and vegetable stir-fry',
    description: 'Tofu with broccoli, pechay or other greens, over a small portion of rice.',
    why: 'A balanced plate of protein, fibre and carbs.',
    icon: 'leaf-outline',
    tags: ['vegetarian', 'protein'],
    lengths: ['short', 'standard'],
  },
  {
    id: 'chicken-plate',
    name: 'Grilled chicken plate',
    description: 'Grilled chicken, a salad or steamed vegetables, and rice or sweet potato.',
    why: 'A complete meal that keeps you full through your eating window.',
    icon: 'restaurant-outline',
    tags: ['protein'],
    lengths: ['short', 'standard'],
  },
];

/** The fast-length group for a fast of `hours`. */
export function fastLengthFor(hours: number): FastLength {
  if (hours >= 24) return 'extended';
  if (hours >= 20) return 'long';
  if (hours >= 16) return 'standard';
  return 'short';
}

export function guideFor(length: FastLength): FastLengthGuide {
  return FAST_LENGTHS.find((g) => g.id === length)!;
}

/** Meal ideas for a fast length, optionally only those with a tag. */
export function mealsFor(length: FastLength, tag?: MealTag | null): MealIdea[] {
  return MEALS.filter((m) => m.lengths.includes(length) && (!tag || m.tags.includes(tag)));
}

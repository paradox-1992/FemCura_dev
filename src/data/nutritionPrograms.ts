import type {
  ActivityLevelId,
  MacroTargets,
  MealType,
  NutritionPreferences,
  NutritionProgram,
  PlannedMealRecipe,
} from '../types';

export const WELLNESS_GOAL_OPTIONS = [
  'Build Muscle',
  'Improve Stamina',
  'Lose weight',
  'Gain weight',
  'Maintain weight',
  'Stay Active',
  'Flexibility & Mobility',
  'Prenatal',
  'None',
] as const;

export const DIET_OPTIONS = [
  'PCOS Friendly',
  'Balanced Diet',
  'Low-Carb',
  'Keto',
  'Vegetarian',
  'Non Veg',
  'DASH Diet',
  'Mediterranean Diet',
  'Paleo',
  'Whole30',
  'Intermittent Fasting',
  'Calorie-Restricted',
  'Other',
] as const;

export const ACTIVITY_LEVEL_OPTIONS: Array<{
  id: ActivityLevelId;
  label: string;
  description: string;
  multiplier: number;
}> = [
  {
    id: 'sedentary',
    label: 'Sedentary',
    description: 'Mostly sitting, little to no exercise',
    multiplier: 1.2,
  },
  {
    id: 'lightly_active',
    label: 'Lightly active',
    description: 'Light movement or exercise 1-2x/week',
    multiplier: 1.35,
  },
  {
    id: 'moderately_active',
    label: 'Moderately active',
    description: 'Regular movement or exercise 3-4x/week',
    multiplier: 1.5,
  },
  {
    id: 'very_active',
    label: 'Very active',
    description: 'Physically demanding lifestyle or exercise 5+ x/week',
    multiplier: 1.68,
  },
  {
    id: 'not_sure',
    label: 'Not Sure',
    description: 'We will estimate a balanced daily activity target',
    multiplier: 1.38,
  },
];

export const ALLERGY_OPTIONS = [
  'Peanuts',
  'Tree nuts',
  'Milk / Dairy',
  'Eggs',
  'Wheat',
  'Gluten',
  'Soy',
  'Fish',
  'Shellfish',
  'Sesame',
  'Lactose intolerance',
  'Gluten intolerance',
  'Histamine intolerance',
  'Fructose intolerance',
  'FODMAP sensitivity',
  'None',
  'Other',
] as const;

export const MEDICAL_CONDITION_OPTIONS = [
  'Diabetes / Prediabetes',
  'PCOS',
  'Thyroid condition',
  'High blood pressure',
  'High cholesterol',
  'Anaemia (Iron deficiency)',
  'IBS / digestive issues',
  'Coeliac disease / gluten sensitivity',
  'Pregnancy',
  'Breastfeeding',
  'None',
  'Prefer not to say',
] as const;

export const CUISINE_OPTIONS = [
  'No preference',
  'American',
  'Spanish',
  'Mexican',
  'Middle Eastern',
  'Turkish',
  'Mediterranean',
  'Italian',
  'Chinese',
  'Japanese',
  'Thai',
  'Pakistani',
  'Indian',
] as const;

export const MEALS_PER_DAY_OPTIONS: Array<{ value: 2 | 3 | 4 | 5; label: string }> = [
  { value: 2, label: '2 meals' },
  { value: 3, label: '3 meals' },
  { value: 4, label: '4 meals' },
  { value: 5, label: '5 meals' },
];

export const DEFAULT_NUTRITION_PREFS: NutritionPreferences = {
  nutritionEnabled: true,
  healthEnabled: true,
  wellnessGoal: 'Maintain weight',
  dietType: 'Balanced Diet',
  activityLevel: 'lightly_active',
  allergies: ['None'],
  medicalConditions: ['None'],
  customMedicalConditions: [],
  heightCm: 164,
  weightKg: 60,
  mealsPerDay: 3,
  cuisine: 'No preference',
  activeProgramId: 'cycle-sync-nutrition',
  age: 26,
};

export function calculateMacroTargets(prefs: NutritionPreferences): MacroTargets {
  const weight = Math.min(180, Math.max(35, prefs.weightKg || 60));
  const height = Math.min(220, Math.max(125, prefs.heightCm || 164));
  const age = Math.min(75, Math.max(15, prefs.age || 26));

  // Mifflin-St Jeor formula for women
  const bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  const activity =
    ACTIVITY_LEVEL_OPTIONS.find((a) => a.id === prefs.activityLevel)?.multiplier ?? 1.35;
  let calories = Math.round((bmr * activity) / 10) * 10;

  if (prefs.wellnessGoal === 'Lose weight') {
    calories -= 300;
  } else if (prefs.wellnessGoal === 'Gain weight' || prefs.wellnessGoal === 'Build Muscle') {
    calories += 220;
  } else if (prefs.wellnessGoal === 'Prenatal') {
    calories += 280;
  }

  if (
    (prefs.activeProgramId === 'pregnancy-trimester-plans' ||
      prefs.activeProgramId === 'postpartum-recovery-plan') &&
    prefs.wellnessGoal !== 'Prenatal'
  ) {
    calories += 180;
  }

  calories = Math.min(3200, Math.max(1350, calories));

  // Macro percentages calibrated to diet type, goal & active nutrition program
  let carbPct = 0.45;
  let proteinPct = 0.27;
  let fatPct = 0.28;

  if (prefs.dietType === 'Keto') {
    carbPct = 0.1;
    proteinPct = 0.25;
    fatPct = 0.65;
  } else if (prefs.dietType === 'Low-Carb' || prefs.dietType === 'PCOS Friendly') {
    carbPct = 0.34;
    proteinPct = 0.31;
    fatPct = 0.35;
  } else if (prefs.wellnessGoal === 'Build Muscle') {
    carbPct = 0.42;
    proteinPct = 0.33;
    fatPct = 0.25;
  } else if (prefs.wellnessGoal === 'Improve Stamina') {
    carbPct = 0.5;
    proteinPct = 0.25;
    fatPct = 0.25;
  }

  if (
    (prefs.activeProgramId === 'pcos-inflammation-gut' ||
      prefs.activeProgramId === 'sugar-reset-14') &&
    prefs.dietType !== 'Keto'
  ) {
    carbPct = Math.min(carbPct, 0.35);
    proteinPct = Math.max(proteinPct, 0.31);
    fatPct = Math.max(0.2, Math.round((1 - carbPct - proteinPct) * 100) / 100);
  }

  return {
    calories,
    carbsG: Math.round((calories * carbPct) / 4),
    proteinG: Math.round((calories * proteinPct) / 4),
    fatG: Math.round((calories * fatPct) / 9),
  };
}

interface RecipeTemplate {
  name: string;
  mealType: MealType;
  cuisines: string[];
  vegetarian: boolean;
  dairyFree: boolean;
  glutenFree: boolean;
  nutFree: boolean;
  eggFree: boolean;
  ingredients: string[];
  recipeSteps: string[];
  ironMg: number;
  folateMcg: number;
  magnesiumMg: number;
  calciumMg: number;
  cycleNote: string;
  imageTone: 'emerald' | 'amber' | 'rose' | 'violet' | 'sky';
}

const RECIPE_CATALOG: RecipeTemplate[] = [
  // Breakfast
  {
    name: 'Savory Herb & Spinach Chickpea Omelette with Avocado',
    mealType: 'breakfast',
    cuisines: ['No preference', 'Mediterranean', 'American', 'Indian'],
    vegetarian: true,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '1/2 cup chickpea flour whisked with warm water & turmeric',
      '1 cup fresh baby spinach, finely chopped',
      '1/4 ripe avocado, sliced',
      '2 tbsp diced cherry tomatoes & fresh cilantro',
      '1 tsp extra-virgin olive oil & pinch of black salt',
    ],
    recipeSteps: [
      'Whisk chickpea flour, warm water, turmeric, cumin, and salt into a smooth batter and rest for 5 minutes.',
      'Warm olive oil in a non-stick skillet over medium heat and wilt the baby spinach for 45 seconds.',
      'Pour the batter evenly over the greens, cover, and cook 3 minutes per side until lightly golden.',
      'Fold onto a warm plate and top with sliced avocado, cherry tomatoes, and fresh herbs.',
    ],
    ironMg: 4.4,
    folateMcg: 165,
    magnesiumMg: 98,
    calciumMg: 110,
    cycleNote: 'Plant protein and slow carbs keep morning blood sugar calm and energy steady.',
    imageTone: 'emerald',
  },
  {
    name: 'Berry Chia Greek Yogurt Parfait with Pumpkin Seeds',
    mealType: 'breakfast',
    cuisines: ['No preference', 'American', 'Mediterranean', 'Turkish'],
    vegetarian: true,
    dairyFree: false,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '3/4 cup plain Greek yogurt (2% or unsweetened)',
      '1 tbsp chia seeds soaked for 10 minutes',
      '1/2 cup fresh blueberries & sliced strawberries',
      '2 tbsp toasted pumpkin seeds & cinnamon',
      '1 tsp raw honey or monk fruit drizzle',
    ],
    recipeSteps: [
      'Stir chia seeds and ground cinnamon into plain Greek yogurt until evenly combined.',
      'Layer half of the yogurt into a chilled bowl followed by fresh berries.',
      'Add the remaining yogurt and finish with crunchy pumpkin seeds and a light drizzle of honey.',
    ],
    ironMg: 2.9,
    folateMcg: 68,
    magnesiumMg: 118,
    calciumMg: 240,
    cycleNote: 'Probiotic cultures, calcium, and zinc-rich pumpkin seeds support hormone balance.',
    imageTone: 'violet',
  },
  {
    name: 'Masala Moong Dal Chilla with Mint Chutney',
    mealType: 'breakfast',
    cuisines: ['Indian', 'Pakistani', 'No preference'],
    vegetarian: true,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '3/4 cup soaked yellow moong lentils, blended smooth',
      '1/4 cup grated carrot & finely diced red onion',
      '1 tsp grated ginger & chopped coriander leaves',
      '1 tsp cold-pressed sesame or avocado oil',
      '2 tbsp fresh mint-coriander lemon chutney',
    ],
    recipeSteps: [
      'Blend soaked moong dal with ginger and a splash of water into a pourable crepe batter.',
      'Fold in grated carrot, diced onion, coriander, and a pinch of roasted cumin.',
      'Spread thin on a warm griddle with a light brush of oil and crisp 2 minutes per side.',
      'Serve hot alongside bright mint-lemon chutney to boost iron absorption.',
    ],
    ironMg: 4.8,
    folateMcg: 185,
    magnesiumMg: 104,
    calciumMg: 95,
    cycleNote: 'High-folate lentils with vitamin C from lemon chutney gently replenish morning energy.',
    imageTone: 'amber',
  },
  {
    name: 'Smoked Salmon & Soft Egg Avocado Toast on Sourdough',
    mealType: 'breakfast',
    cuisines: ['No preference', 'American', 'Spanish', 'Italian'],
    vegetarian: false,
    dairyFree: true,
    glutenFree: false,
    nutFree: true,
    eggFree: false,
    ingredients: [
      '1 slice whole-grain sourdough toast',
      '75g wild smoked salmon',
      '1 soft-boiled pasture-raised egg',
      '1/3 mashed avocado with lemon zest & dill',
      '1 cup arugula tossed with lemon juice',
    ],
    recipeSteps: [
      'Simmer the egg for 6.5 minutes, chill briefly in cool water, and peel cleanly.',
      'Toast sourdough until crisp and spread mashed lemon-avocado across the warm slice.',
      'Layer wild salmon ribbons, halved soft egg, fresh dill, and peppery arugula on the side.',
    ],
    ironMg: 3.1,
    folateMcg: 115,
    magnesiumMg: 78,
    calciumMg: 85,
    cycleNote: 'Omega-3 EPA/DHA and choline nourish cognitive clarity and reduce inflammation.',
    imageTone: 'rose',
  },
  // Lunch
  {
    name: 'Mediterranean Quinoa, Roasted Chickpea & Lemon Herb Bowl',
    mealType: 'lunch',
    cuisines: ['Mediterranean', 'Middle Eastern', 'Turkish', 'No preference', 'Spanish'],
    vegetarian: true,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '3/4 cup cooked tri-color quinoa',
      '1/2 cup spiced roasted chickpeas',
      '1 cup cucumber, cherry tomato & baby greens salad',
      '2 tbsp lemon-tahini garlic dressing',
      '2 tbsp pomegranate arils & fresh parsley',
    ],
    recipeSteps: [
      'Roast rinsed chickpeas with olive oil, smoked paprika, and cumin at 200°C for 18 minutes.',
      'Arrange warm quinoa at the base of your bowl with crisp cucumber, greens, and tomatoes.',
      'Whisk tahini, fresh lemon juice, warm water, and minced garlic until silky.',
      'Top with roasted chickpeas, drizzle dressing generously, and scatter pomegranate arils.',
    ],
    ironMg: 5.6,
    folateMcg: 190,
    magnesiumMg: 145,
    calciumMg: 165,
    cycleNote: 'Magnesium-dense quinoa and tahini ease tension while delivering steady afternoon fuel.',
    imageTone: 'emerald',
  },
  {
    name: 'Herb-Grilled Chicken, Sweet Potato & Kale Harvest Plate',
    mealType: 'lunch',
    cuisines: ['American', 'Mediterranean', 'Mexican', 'No preference'],
    vegetarian: false,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '130g lemon-oregano grilled chicken breast',
      '1 cup roasted cubed sweet potato',
      '1.5 cups massaged baby kale with olive oil & apple cider vinegar',
      '1/4 sliced avocado & 1 tbsp pumpkin seeds',
    ],
    recipeSteps: [
      'Toss sweet potato cubes in olive oil and rosemary and roast at 200°C for 22 minutes.',
      'Sear marinated chicken breast 5 minutes per side until juicy and cooked through; rest 4 minutes.',
      'Massage baby kale gently with olive oil and vinegar to tenderize.',
      'Plate sliced chicken with warm sweet potato, kale, avocado, and toasted pumpkin seeds.',
    ],
    ironMg: 3.9,
    folateMcg: 130,
    magnesiumMg: 112,
    calciumMg: 140,
    cycleNote: 'Lean complete protein and beta-carotene-rich sweet potato curb afternoon slumps.',
    imageTone: 'amber',
  },
  {
    name: 'Palak Paneer & Jeera Brown Rice Bowl with Kachumber',
    mealType: 'lunch',
    cuisines: ['Indian', 'Pakistani', 'No preference'],
    vegetarian: true,
    dairyFree: false,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '100g cubed fresh paneer lightly pan-seared',
      '2 cups blanched spinach pureed with ginger, garlic & tomato',
      '2/3 cup steamed cumin brown basmati rice',
      '1/2 cup crisp cucumber-tomato-lemon kachumber salad',
    ],
    recipeSteps: [
      'Blanch spinach for 60 seconds, rinse in cool water, and blend smooth with ginger and garlic.',
      'Simmer chopped tomato with cumin and coriander for 5 minutes, then stir in the spinach puree.',
      'Fold in lightly browned paneer cubes and simmer gently for 4 minutes.',
      'Serve alongside fragrant cumin brown rice and fresh lemon kachumber.',
    ],
    ironMg: 6.2,
    folateMcg: 215,
    magnesiumMg: 138,
    calciumMg: 310,
    cycleNote: 'Bioavailable calcium and iron-rich spinach support bone density and cycle recovery.',
    imageTone: 'emerald',
  },
  {
    name: 'Ginger Sesame Tofu & Edamame Brown Rice Stir-Fry',
    mealType: 'lunch',
    cuisines: ['Japanese', 'Chinese', 'Thai', 'No preference'],
    vegetarian: true,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '140g extra-firm organic tofu, cubed & crisped',
      '1/2 cup shelled edamame & 1 cup broccoli florets',
      '2/3 cup steamed jasmine brown rice',
      '1 tbsp gluten-free tamari, grated fresh ginger & rice vinegar',
      '1 tsp toasted sesame seeds & scallions',
    ],
    recipeSteps: [
      'Press tofu briefly and pan-sear cubes in a light coat of avocado oil until golden on edges.',
      'Stir-fry broccoli florets, sliced bell pepper, and edamame for 3 minutes until bright crisp-tender.',
      'Whisk tamari, fresh ginger, garlic, and rice vinegar and glaze over the skillet.',
      'Spoon over warm brown rice and garnish with scallions.',
    ],
    ironMg: 4.9,
    folateMcg: 230,
    magnesiumMg: 132,
    calciumMg: 245,
    cycleNote: 'Phytoestrogen-balancing edamame and cruciferous broccoli support healthy liver detox.',
    imageTone: 'sky',
  },
  // Dinner
  {
    name: 'Miso-Glazed Baked Salmon with Asparagus & Wild Rice',
    mealType: 'dinner',
    cuisines: ['Japanese', 'No preference', 'American', 'Mediterranean'],
    vegetarian: false,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '140g wild salmon fillet brushed with light white miso & ginger',
      '1 bunch trimmed asparagus spears',
      '2/3 cup cooked wild & brown rice blend',
      '1 tsp toasted sesame oil & fresh lime wedge',
    ],
    recipeSteps: [
      'Preheat oven to 200°C and line a baking sheet with parchment.',
      'Brush salmon with white miso, grated ginger, and lime juice; toss asparagus with olive oil.',
      'Bake together for 13–15 minutes until salmon flakes effortlessly with a fork.',
      'Serve over warm wild rice with an extra squeeze of fresh lime.',
    ],
    ironMg: 3.4,
    folateMcg: 175,
    magnesiumMg: 118,
    calciumMg: 105,
    cycleNote: 'Anti-inflammatory omega-3s and asparagus folate calm cramps and support overnight rest.',
    imageTone: 'rose',
  },
  {
    name: 'Warm Red Lentil, Spinach & Roasted Cauliflower Curry',
    mealType: 'dinner',
    cuisines: ['Indian', 'Pakistani', 'Thai', 'No preference'],
    vegetarian: true,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '3/4 cup red split lentils simmered with turmeric & ginger',
      '1 cup roasted cauliflower florets',
      '1.5 cups fresh baby spinach wilted into curry',
      '3 tbsp light coconut milk & fresh cilantro',
      '1/2 cup cooked basmati rice or quinoa',
    ],
    recipeSteps: [
      'Saute diced onion, garlic, ginger, turmeric, and garam masala in 1 tsp oil until fragrant.',
      'Add rinsed red lentils and vegetable broth; simmer 15 minutes until velvety.',
      'Stir in light coconut milk, roasted cauliflower, and baby spinach until wilted.',
      'Finish with fresh lemon juice and cilantro; serve warm over rice or quinoa.',
    ],
    ironMg: 6.4,
    folateMcg: 225,
    magnesiumMg: 136,
    calciumMg: 115,
    cycleNote: 'Warming turmeric, ginger, and iron-rich lentils soothe bloating and replenish minerals.',
    imageTone: 'amber',
  },
  {
    name: 'Tuscan White Bean, Zucchini & Tomato Basil Skillet',
    mealType: 'dinner',
    cuisines: ['Italian', 'Mediterranean', 'Spanish', 'No preference'],
    vegetarian: true,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '1 cup cannellini beans, rinsed',
      '1 medium zucchini & 1 cup cherry tomatoes',
      '2 cloves garlic, rosemary & fresh basil leaves',
      '1 tbsp extra-virgin olive oil & 1/2 cup cooked farro or quinoa',
    ],
    recipeSteps: [
      'Warm olive oil in a heavy skillet and saute garlic and zucchini coins for 4 minutes.',
      'Add cherry tomatoes and cannellini beans with a splash of broth; simmer 8 minutes.',
      'Fold in torn basil leaves and cracked black pepper.',
      'Spoon over warm grain base for a cozy, fiber-rich evening meal.',
    ],
    ironMg: 4.5,
    folateMcg: 168,
    magnesiumMg: 114,
    calciumMg: 130,
    cycleNote: 'Gentle soluble fiber supports overnight gut regularity and restful sleep.',
    imageTone: 'rose',
  },
  {
    name: 'Cilantro-Lime Black Bean & Fajita Veggie Bowl',
    mealType: 'dinner',
    cuisines: ['Mexican', 'Spanish', 'American', 'No preference'],
    vegetarian: true,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '3/4 cup seasoned black beans with cumin & oregano',
      '1 cup charred bell peppers & red onion strips',
      '1/2 cup cilantro-lime cauliflower-brown rice blend',
      '1/3 sliced avocado & fresh pico de gallo',
    ],
    recipeSteps: [
      'Sear sliced bell peppers and red onions in a hot skillet with cumin and smoked paprika for 5 minutes.',
      'Warm black beans with a splash of lime juice and minced garlic.',
      'Layer cilantro-lime rice, warm beans, fajita vegetables, avocado, and bright pico de gallo.',
    ],
    ironMg: 4.7,
    folateMcg: 195,
    magnesiumMg: 128,
    calciumMg: 95,
    cycleNote: 'Balanced complex carbs and magnesium support serotonin synthesis before bed.',
    imageTone: 'emerald',
  },
  // Snacks
  {
    name: 'Dark Chocolate (75%), Tart Cherries & Roasted Pepitas',
    mealType: 'snack',
    cuisines: ['No preference', 'American', 'Mediterranean', 'Italian'],
    vegetarian: true,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '2 squares (20g) 75% dark chocolate',
      '2 tbsp roasted pumpkin seeds (pepitas)',
      '1/4 cup unsweetened dried or fresh tart cherries',
    ],
    recipeSteps: [
      'Portion dark chocolate squares, roasted pepitas, and tart cherries into a small snack bowl.',
      'Enjoy mindfully mid-afternoon or after dinner to satisfy sweet cravings cleanly.',
    ],
    ironMg: 3.2,
    folateMcg: 24,
    magnesiumMg: 122,
    calciumMg: 35,
    cycleNote: 'Natural magnesium and tart cherry melatonin curb PMS cravings and ease tension.',
    imageTone: 'violet',
  },
  {
    name: 'Crisp Cucumber, Carrot Sticks & Roasted Beet Hummus',
    mealType: 'snack',
    cuisines: ['No preference', 'Middle Eastern', 'Mediterranean', 'Turkish', 'Indian'],
    vegetarian: true,
    dairyFree: true,
    glutenFree: true,
    nutFree: true,
    eggFree: true,
    ingredients: [
      '1/3 cup roasted beet & chickpea hummus',
      '1 cup crisp cucumber spears, baby carrots & bell pepper strips',
      '1 tsp toasted hemp hearts & squeeze of lemon',
    ],
    recipeSteps: [
      'Spoon roasted beet hummus into a shallow dish and top with hemp hearts and lemon juice.',
      'Serve alongside chilled, crunchy sliced vegetables for effortless afternoon hydration and fiber.',
    ],
    ironMg: 2.1,
    folateMcg: 88,
    magnesiumMg: 62,
    calciumMg: 58,
    cycleNote: 'Beetroot nitrates and hydrating veggies reduce afternoon fatigue and bloating.',
    imageTone: 'rose',
  },
];

function recipeMatchesConstraints(recipe: RecipeTemplate, prefs: NutritionPreferences): boolean {
  const isVeg = prefs.dietType === 'Vegetarian';
  if (isVeg && !recipe.vegetarian) return false;

  const allergiesLower = prefs.allergies.map((a) => a.toLowerCase());
  const needsDairyFree = allergiesLower.some((a) => a.includes('dairy') || a.includes('lactose'));
  const needsGlutenFree =
    allergiesLower.some((a) => a.includes('gluten') || a.includes('wheat')) ||
    prefs.medicalConditions.some((c) => c.toLowerCase().includes('coeliac'));
  const needsEggFree = allergiesLower.some((a) => a.includes('egg'));

  if (needsDairyFree && !recipe.dairyFree) return false;
  if (needsGlutenFree && !recipe.glutenFree) return false;
  if (needsEggFree && !recipe.eggFree) return false;

  return true;
}

export function buildPersonalizedDailyMealPlan(
  prefs: NutritionPreferences,
  targets: MacroTargets,
  stageLabel: string,
  dateIso: string,
): PlannedMealRecipe[] {
  const dayHash = dateIso.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const slots: Array<{ slotLabel: string; mealType: MealType; share: number }> =
    prefs.mealsPerDay === 2
      ? [
          { slotLabel: 'Brunch', mealType: 'breakfast', share: 0.45 },
          { slotLabel: 'Dinner', mealType: 'dinner', share: 0.55 },
        ]
      : prefs.mealsPerDay === 4
        ? [
            { slotLabel: 'Breakfast', mealType: 'breakfast', share: 0.26 },
            { slotLabel: 'Lunch', mealType: 'lunch', share: 0.31 },
            { slotLabel: 'Afternoon Snack', mealType: 'snack', share: 0.14 },
            { slotLabel: 'Dinner', mealType: 'dinner', share: 0.29 },
          ]
        : prefs.mealsPerDay === 5
          ? [
              { slotLabel: 'Breakfast', mealType: 'breakfast', share: 0.24 },
              { slotLabel: 'Mid-Morning Snack', mealType: 'snack', share: 0.11 },
              { slotLabel: 'Lunch', mealType: 'lunch', share: 0.28 },
              { slotLabel: 'Afternoon Snack', mealType: 'snack', share: 0.11 },
              { slotLabel: 'Dinner', mealType: 'dinner', share: 0.26 },
            ]
          : [
              { slotLabel: 'Breakfast', mealType: 'breakfast', share: 0.3 },
              { slotLabel: 'Lunch', mealType: 'lunch', share: 0.36 },
              { slotLabel: 'Dinner', mealType: 'dinner', share: 0.34 },
            ];

  const usedNames = new Set<string>();
  const activeProgram = prefs.activeProgramId
    ? NUTRITION_PROGRAMS.find((p) => p.id === prefs.activeProgramId)
    : undefined;
  const programShift = prefs.activeProgramId
    ? prefs.activeProgramId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
    : 0;

  return slots.map((slot, idx) => {
    const candidates = RECIPE_CATALOG.filter(
      (r) => r.mealType === slot.mealType && recipeMatchesConstraints(r, prefs),
    );
    const pool =
      candidates.length > 0
        ? candidates
        : RECIPE_CATALOG.filter((r) => r.mealType === slot.mealType);

    // Prefer user's selected cuisine if available
    const cuisineMatched =
      prefs.cuisine && prefs.cuisine !== 'No preference'
        ? pool.filter((r) => r.cuisines.includes(prefs.cuisine))
        : [];

    const basePool = cuisineMatched.length > 0 ? [...cuisineMatched] : [...pool];
    // Sort by program micronutrient focus when an active program targets specific nutrients
    if (prefs.activeProgramId === 'iron-support-program') {
      basePool.sort((a, b) => b.ironMg - a.ironMg);
    } else if (
      prefs.activeProgramId === 'fertility-support-program' ||
      prefs.activeProgramId === 'pregnancy-trimester-plans'
    ) {
      basePool.sort((a, b) => b.folateMcg - a.folateMcg);
    } else if (prefs.activeProgramId === 'pms-bloating-support') {
      basePool.sort((a, b) => b.magnesiumMg - a.magnesiumMg);
    }

    const rotatedStart = (dayHash + programShift + idx) % basePool.length;
    const rotated = [...basePool.slice(rotatedStart), ...basePool.slice(0, rotatedStart)];
    const picked = rotated.find((r) => !usedNames.has(r.name)) ?? rotated[0];
    usedNames.add(picked.name);

    const calories = Math.round((targets.calories * slot.share) / 5) * 5;
    const carbsG = Math.round(targets.carbsG * slot.share);
    const proteinG = Math.round(targets.proteinG * slot.share);
    const fatG = Math.round(targets.fatG * slot.share);

    return {
      id: `plan_${dateIso}_${prefs.activeProgramId ?? 'default'}_${slot.mealType}_${idx}`,
      slotLabel: slot.slotLabel,
      mealType: slot.mealType,
      name: picked.name,
      calories,
      carbsG,
      proteinG,
      fatG,
      ironMg: picked.ironMg,
      folateMcg: picked.folateMcg,
      magnesiumMg: picked.magnesiumMg,
      calciumMg: picked.calciumMg,
      ingredients: picked.ingredients,
      recipeSteps: picked.recipeSteps,
      cycleNote: activeProgram
        ? `${picked.cycleNote} Aligned with ${activeProgram.shortTitle} (${stageLabel}).`
        : `${picked.cycleNote} Tailored for ${stageLabel}.`,
      imageTone: picked.imageTone,
    };
  });
}

export const NUTRITION_PROGRAMS: NutritionProgram[] = [
  {
    id: 'endometriosis-support',
    title: 'Endometriosis Inflammation Support Program',
    shortTitle: 'Endometriosis Inflammation Support',
    durationLabel: '21-Day Plan',
    focusTag: 'Anti-Inflammatory',
    description:
      'Designed around gentle, anti-inflammatory whole foods rich in omega-3 fatty acids, colorful polyphenols, and soluble fiber to calm pelvic tension and support daily comfort.',
    whatYouGet: [
      'Daily anti-inflammatory meal combinations rich in EPA/DHA and turmeric',
      'Gentle gut-soothing swaps to minimize bloating and prostaglandin spikes',
      'Magnesium & iron replenishment pairings for menstrual comfort',
      'Simple grocery and hydration checklist for flare-up days',
    ],
    quote:
      'Nourishing your body gently every day creates a calmer, steadier foundation from the inside out.',
    dos: [
      'Include fatty fish, flax, or chia seeds daily for omega-3 support',
      'Fill half your plate with colorful steamed or roasted vegetables',
      'Pair warm ginger, turmeric, and green tea with meals',
      'Stay hydrated with mineral-rich water and herbal infusions',
    ],
    donts: [
      'Avoid skipping meals, which can spike stress hormones and pain sensitivity',
      'Limit heavily fried oils, excess refined sugar, and ultra-processed snacks',
      'Avoid excessive caffeine late in the day when cramping is active',
    ],
    palette: { from: '#1A3B31', to: '#121E1B', accent: '#34D399' },
    artKind: 'herbs',
  },
  {
    id: 'sugar-reset-14',
    title: '14-Day Added Sugar Reset Program',
    shortTitle: '14-Day Added Sugar Reset',
    durationLabel: '14-Day Reset',
    focusTag: 'Blood Sugar Balance',
    description:
      'A practical, craving-friendly 2-week reset that swaps hidden added sugars for naturally sweet berries, savory protein breakfasts, and fiber-first plates.',
    whatYouGet: [
      'Savory high-protein breakfast blueprints that quiet afternoon cravings',
      'Smart label-reading tips to spot hidden syrups in everyday sauces',
      'Whole-fruit and dark-cacao dessert ideas that satisfy without crashes',
      'Daily energy & mood check-ins to track steadier focus',
    ],
    quote:
      'Steady blood sugar is one of the kindest gifts you can give your mood, skin, and hormones.',
    dos: [
      'Start breakfast with 20g+ protein and healthy fats before carbs',
      'Pair fruit with Greek yogurt, seeds, or nut butter for slower glucose release',
      'Keep cinnamon, vanilla, and berries handy for natural sweetness',
    ],
    donts: [
      'Avoid sugary coffees, sweetened teas, and sodas on an empty stomach',
      'Do not under-eat lunch—under-fueling triggers 4 PM sugar cravings',
      'Skip restrictive all-or-nothing rules; focus on steady swaps',
    ],
    palette: { from: '#3B2330', to: '#1A1318', accent: '#F472B6' },
    artKind: 'berries',
  },
  {
    id: 'glow-skin-health',
    title: 'Glow & Skin Health Nutrition Plan',
    shortTitle: 'Glow & Skin Health',
    durationLabel: '28-Day Plan',
    focusTag: 'Skin & Collagen',
    description:
      'Feed clear, luminous skin across every phase of your cycle with vitamin C, zinc, omega-3s, antioxidant berries, and low-glycemic hydration habits.',
    whatYouGet: [
      'Collagen-supporting vitamin C + clean protein meal pairings',
      'Low-glycemic swaps designed for premenstrual breakout prevention',
      'Zinc & selenium rich seed combinations for calm skin barriers',
      'Daily hydration & electrolyte timing tips',
    ],
    quote:
      'Radiant skin begins with colorful nourishment, deep hydration, and peaceful digestion.',
    dos: [
      'Eat vitamin C rich foods like citrus, kiwi, and bell peppers daily',
      'Add pumpkin seeds, walnuts, or wild salmon for skin-calming zinc & omega-3',
      'Drink 2L+ water steadily across morning and afternoon',
    ],
    donts: [
      'Limit high-glycemic sugary treats right before your period',
      'Avoid overly salty late-night snacks that increase morning puffiness',
    ],
    palette: { from: '#3C2A1A', to: '#1B1612', accent: '#FB923C' },
    artKind: 'citrus',
  },
  {
    id: 'pcos-inflammation-gut',
    title: 'PCOS Inflammation & Gut Support Plan',
    shortTitle: 'PCOS & Gut Support',
    durationLabel: '30-Day Plan',
    focusTag: 'Insulin & Gut Health',
    description:
      'Built for insulin sensitivity, hormone harmony, and comfortable digestion using high-fiber legumes, fermented foods, spearmint tea, and balanced protein-forward meals.',
    whatYouGet: [
      'Balanced 30g-protein meal structures for smoother insulin response',
      'Prebiotic & probiotic gut diversity checklist each week',
      'Cycle-friendly slow-carb portions without extreme restriction',
      'Inositol-rich food highlights like citrus, beans, and whole grains',
    ],
    quote:
      'Consistency over perfection turns everyday meals into powerful hormonal support.',
    dos: [
      'Include a palm-sized protein source and fiber at every meal and snack',
      'Walk for 10 minutes after your largest meal to support glucose balance',
      'Add fermented foods like kefir, kimchi, or plain yogurt regularly',
    ],
    donts: [
      'Avoid eating naked refined carbs without protein, fiber, or healthy fat',
      'Do not slash calories aggressively—under-eating elevates cortisol',
    ],
    palette: { from: '#1D332B', to: '#131C19', accent: '#4ADE80' },
    artKind: 'leaf',
  },
  {
    id: 'hormone-support-program',
    title: 'Hormone Support Nutrition Program',
    shortTitle: 'Hormone Support Program',
    durationLabel: '28-Day Plan',
    focusTag: 'Endocrine Balance',
    description:
      'A foundational program focused on cruciferous vegetables, healthy fats, B-vitamins, and mineral replenishment to support estrogen metabolism and progesterone rhythm.',
    whatYouGet: [
      'Cruciferous veggie + healthy fat pairings for clean hormone clearance',
      'Seed rotation and mineral-rich snack options across all 4 cycle phases',
      'Magnesium & vitamin B6 evening meals for calm luteal sleep',
    ],
    quote:
      'Your hormones listen to every nourishing meal, glass of water, and restful night you give yourself.',
    dos: [
      'Eat healthy fats like olive oil, avocado, and seeds to build hormone precursors',
      'Include broccoli, cauliflower, or kale 4+ times per week',
      'Prioritize regular meal timing every 3.5 to 4.5 hours',
    ],
    donts: [
      'Avoid skipping breakfast and running solely on coffee',
      'Limit alcohol during late luteal days when sleep is more sensitive',
    ],
    palette: { from: '#2E2044', to: '#171422', accent: '#A78BFA' },
    artKind: 'bowl',
  },
  {
    id: 'iron-support-program',
    title: 'Iron Support Nutrition Program',
    shortTitle: 'Iron Support Program',
    durationLabel: '21-Day Plan',
    focusTag: 'Energy & Ferritin',
    description:
      'Boost energy and restore iron stores naturally by combining heme and plant iron sources with vitamin C enhancers while timing tea and coffee smartly.',
    whatYouGet: [
      'High-iron lunch and dinner pairings with natural vitamin C enhancers',
      'Smart coffee/tea spacing tips to maximize mineral absorption',
      'Folate & B12 synergy guides for sustained daytime stamina',
    ],
    quote:
      'Small absorption habits make every iron-rich meal work twice as hard for your energy.',
    dos: [
      'Pair lentils, spinach, and beans with lemon juice, tomatoes, or bell peppers',
      'Space coffee and black tea at least 45–60 minutes away from iron-rich meals',
      'Include pumpkin seeds, dark leafy greens, or lean proteins daily',
    ],
    donts: [
      'Avoid drinking strong tea right alongside your main iron-rich meal',
      'Do not ignore persistent fatigue—consider checking ferritin with your doctor',
    ],
    palette: { from: '#401C28', to: '#1B1316', accent: '#FB7185' },
    artKind: 'berries',
  },
  {
    id: 'pms-bloating-support',
    title: 'PMS Bloating & Water Retention Support',
    shortTitle: 'PMS Bloating Support',
    durationLabel: '14-Day Plan',
    focusTag: 'Luteal Relief',
    description:
      'Ease premenstrual heaviness and fluid retention with potassium-rich produce, gentle cooked vegetables, magnesium, and soothing herbal teas.',
    whatYouGet: [
      'Potassium + magnesium meal blueprints to rebalance sodium gently',
      'Warm, easy-to-digest soups and bowls for sensitive premenstrual days',
      'Craving-calming evening snacks that support calm mood and sleep',
    ],
    quote:
      'Gentle warmth, potassium-rich produce, and steady hydration help your body release tension naturally.',
    dos: [
      'Eat potassium-rich avocado, cucumber, sweet potato, and leafy greens',
      'Sip peppermint, fennel, or ginger infusion after meals',
      'Choose cooked warm vegetables over large raw salads when bloated',
    ],
    donts: [
      'Limit very salty packaged meals and carbonated sugary drinks before your period',
      'Avoid eating rushed meals late at night',
    ],
    palette: { from: '#1B3442', to: '#121B22', accent: '#38BDF8' },
    artKind: 'herbs',
  },
  {
    id: 'cycle-sync-nutrition',
    title: 'Cycle-Sync Nutrition Plan',
    shortTitle: 'Cycle-Sync Nutrition',
    durationLabel: 'Full Cycle Plan',
    focusTag: '4-Phase Sync',
    description:
      'Automatically align your plate with Menstrual replenishment, Follicular freshness, Ovulatory antioxidants, and Luteal slow-release warmth.',
    whatYouGet: [
      'Phase-by-phase ingredient focus updated as your cycle progresses',
      'Balanced macro targets that flex with rising and resting energy',
      'Practical 15-minute recipes matched to your cuisine & allergies',
    ],
    quote:
      'Eating in rhythm with your cycle turns nutrition from a chore into intuitive self-care.',
    dos: [
      'Menstrual: warm iron-rich stews, broths, and ginger',
      'Follicular: vibrant greens, fermented foods, and lean proteins',
      'Ovulation: fiber-rich berries, cruciferous veggies, and hydration',
      'Luteal: complex carbs, magnesium, and calcium-rich comfort bowls',
    ],
    donts: [
      'Avoid rigid identical menus when your hunger naturally rises in late luteal week',
      'Do not skip complex carbs when mood and sleep need extra support',
    ],
    palette: { from: '#381B34', to: '#19131C', accent: '#EC2E7C' },
    artKind: 'bowl',
  },
  {
    id: 'fertility-support-program',
    title: 'Fertility Support Nutrition Program',
    shortTitle: 'Fertility Support',
    durationLabel: '30-Day Plan',
    focusTag: 'Preconception',
    description:
      'Mediterranean-inspired preconception nutrition centered on folate, choline, omega-3 DHA, antioxidants, and plant-forward proteins.',
    whatYouGet: [
      'Daily 400+ mcg folate & choline meal suggestions',
      'Antioxidant-rich Mediterranean plate blueprints',
      'Gentle hydration and blood-sugar balance routines',
    ],
    quote:
      'Every nourishing choice builds a vibrant, nutrient-rich foundation for your future.',
    dos: [
      'Include leafy greens, lentils, eggs, and omega-3 rich fish or walnuts',
      'Cook with extra-virgin olive oil and colorful spices',
      'Discuss a quality prenatal supplement with your clinician',
    ],
    donts: [
      'Limit trans fats, excessive caffeine, and high-mercury fish',
      'Avoid crash dieting while trying to conceive',
    ],
    palette: { from: '#243528', to: '#141B16', accent: '#4ADE80' },
    artKind: 'grain',
  },
  {
    id: 'postpartum-recovery-plan',
    title: 'Postpartum Recovery Nutrition Program',
    shortTitle: 'Postpartum Recovery',
    durationLabel: '28-Day Plan',
    focusTag: 'Fourth Trimester',
    description:
      'Warm, mineral-dense, one-handed meals designed to replenish iron, collagen, protein, and hydration during fourth-trimester healing.',
    whatYouGet: [
      'Warming stews, oats, and protein snacks easy to eat one-handed',
      'Iron, zinc, and omega-3 recovery nutrient spotlights',
      'Hydration and lactation-friendly snack pairings',
    ],
    quote:
      'Healing takes nourishment—caring for yourself is part of caring for your little one.',
    dos: [
      'Keep hydrating drinks and protein-rich snacks within arm’s reach',
      'Prioritize warm, easily digestible soups, oats, and slow-cooked meals',
    ],
    donts: [
      'Do not rush into calorie deficits during postpartum recovery',
      'Avoid skipping snacks on busy newborn days',
    ],
    palette: { from: '#3B2822', to: '#1A1514', accent: '#FDBA74' },
    artKind: 'grain',
  },
  {
    id: 'pregnancy-trimester-plans',
    title: 'Pregnancy Trimester Nutrition Plans',
    shortTitle: 'Pregnancy Trimester Plans',
    durationLabel: 'Trimester 1–3',
    focusTag: 'Prenatal Care',
    description:
      'Gentle trimester-adapted nutrition covering nausea-friendly first-trimester bites, second-trimester iron & calcium growth, and third-trimester energy.',
    whatYouGet: [
      '600 mcg folate, 27 mg iron, and 1,000 mg calcium meal ideas',
      'Small frequent snack options for sensitive nausea days',
      'Clear pasteurized & cooked food-safety guidance',
    ],
    quote:
      'Small, steady, nourishing bites add up beautifully across every week of pregnancy.',
    dos: [
      'Choose cooked low-mercury salmon, eggs, yogurt, beans, and leafy greens',
      'Eat smaller frequent meals when appetite or digestion feels tight',
    ],
    donts: [
      'Avoid unpasteurized cheeses, raw fish, and undercooked meats',
      'Keep caffeine within clinician-recommended prenatal limits',
    ],
    palette: { from: '#3B1E30', to: '#191319', accent: '#F472B6' },
    artKind: 'citrus',
  },
];

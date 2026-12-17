import type { CyclePhaseId } from '../types';

export interface DailyTipItem {
  category: string;
  title: string;
  body: string;
}

export const DAILY_TIPS_BY_PHASE: Record<CyclePhaseId, DailyTipItem[]> = {
  follicular: [
    {
      category: 'Period',
      title: 'Cardio Activity Increase',
      body: 'Add swimming or cycling to capitalize on rising energy, enhancing cardiovascular health scientifically.',
    },
    {
      category: 'Nutrition',
      title: 'Folate-Rich Greens',
      body: 'Pair asparagus, edamame, or baby spinach with citrus and soft-boiled eggs to nourish developing follicles.',
    },
    {
      category: 'Hydration',
      title: 'Electrolyte Morning Start',
      body: 'Begin your day with a full glass of water and minerals before caffeine to keep energy steady.',
    },
    {
      category: 'Mind',
      title: 'Creative Planning Window',
      body: 'Use rising estrogen clarity to map new habits, start projects, or schedule social workouts.',
    },
    {
      category: 'Sleep',
      title: 'Consistent Wake Anchor',
      body: 'Ten minutes of natural morning light reinforces circadian rhythm and steadier mood all week.',
    },
  ],
  menstrual: [
    {
      category: 'Period',
      title: 'Gentle Pelvic Mobility',
      body: 'Light walking, child’s pose, and warm compresses help relax uterine tension and improve circulation.',
    },
    {
      category: 'Nutrition',
      title: 'Iron + Vitamin C Pairing',
      body: 'Combine red lentils, spinach, or lean beef with bell peppers or lemon juice to enhance iron absorption.',
    },
    {
      category: 'Hydration',
      title: 'Warm Herbal Infusions',
      body: 'Sip ginger, raspberry leaf, or chamomile tea to ease cramping and soften water retention.',
    },
    {
      category: 'Rest',
      title: 'Earlier Sleep Window',
      body: 'Allow an extra 30–45 minutes of evening wind-down while progesterone and estrogen are at baseline.',
    },
    {
      category: 'Care',
      title: 'Track Flow Intensity',
      body: 'Logging light, medium, or heavy days helps FemCura refine your cycle variation forecast.',
    },
  ],
  ovulation: [
    {
      category: 'Period',
      title: 'Peak Strength & HIIT',
      body: 'Energy and neuromuscular coordination peak around ovulation—ideal for challenging resistance sets.',
    },
    {
      category: 'Nutrition',
      title: 'Cruciferous Fiber Support',
      body: 'Include broccoli sprouts, arugula, and fresh berries to support healthy hormone metabolism.',
    },
    {
      category: 'Fertility',
      title: 'Peak Fertile Window',
      body: 'If you are planning pregnancy, note cervical signs and hydration alongside your ovulation peak.',
    },
    {
      category: 'Hydration',
      title: 'Extra 500 ml on Active Days',
      body: 'Higher body output increases fluid demand—keep water nearby during afternoon movement.',
    },
    {
      category: 'Mind',
      title: 'High-Connection Days',
      body: 'A naturally strong window for presentations, collaborative work, or group training sessions.',
    },
  ],
  luteal: [
    {
      category: 'Period',
      title: 'Low-Impact Pilates & Strength',
      body: 'Swap exhaustive sprints for controlled Pilates, walking, or moderate resistance as progesterone rises.',
    },
    {
      category: 'Nutrition',
      title: 'Magnesium & Slow Carbs',
      body: 'Roasted sweet potatoes, pumpkin seeds, and dark cacao help stabilize blood sugar and ease cravings.',
    },
    {
      category: 'Sleep',
      title: 'Cooler Bedroom Setup',
      body: 'Progesterone slightly raises core body temperature—a cooler bedroom supports deeper REM sleep.',
    },
    {
      category: 'Hydration',
      title: 'Ease Bloating Naturally',
      body: 'Steady water intake paired with potassium-rich avocado or cucumber helps counter water retention.',
    },
    {
      category: 'Mind',
      title: 'Protect Quiet Evenings',
      body: 'Build buffer time into your schedule and log mood shifts early to spot recurring PMS patterns.',
    },
  ],
};

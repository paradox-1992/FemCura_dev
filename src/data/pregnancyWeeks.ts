export interface PregnancyWeekDetail {
  week: number;
  trimester: 1 | 2 | 3;
  approxSize: string;
  lengthCm: string;
  title: string;
  summary: string;
  bodyChanges: string;
  nutritionTip: string;
  stageVisual: 'cell' | 'cluster' | 'embryo' | 'early_fetus' | 'mid_fetus' | 'full_term';
}

const WEEK_ANCHORS: Array<{
  minWeek: number;
  maxWeek: number;
  size: string;
  lengthCm: string;
  title: string;
  summary: string;
  bodyChanges: string;
  nutritionTip: string;
  stageVisual: PregnancyWeekDetail['stageVisual'];
}> = [
  {
    minWeek: 1,
    maxWeek: 2,
    size: 'Pinpoint',
    lengthCm: '0.1 mm',
    title: 'Preparing for Conception',
    summary:
      'Healthcare providers count pregnancy from the first day of your last menstrual period. Your uterine lining is renewing and follicles are maturing as your body prepares for ovulation.',
    bodyChanges:
      'Hormone levels begin rising toward ovulation. This is an ideal window to prioritize restful sleep, hydration, and prenatal folate.',
    nutritionTip: 'Target 400–600 mcg daily folate through leafy greens, lentils, or prenatal vitamins.',
    stageVisual: 'cell',
  },
  {
    minWeek: 3,
    maxWeek: 4,
    size: 'Microscopic Cluster',
    lengthCm: '0.5–1.5 mm',
    title: 'Early Implantation & Confirming Pregnancy',
    summary:
      'A tiny cluster of dividing cells travels to the uterus and begins implanting into the nutrient-rich lining. Early hCG production starts signaling your body to sustain the pregnancy.',
    bodyChanges:
      'You may notice mild fatigue, tender breasts, heightened smell sensitivity, or light implantation spotting around the time a period would normally begin.',
    nutritionTip: 'Keep folate, choline, and iron steady while avoiding unpasteurized foods.',
    stageVisual: 'cluster',
  },
  {
    minWeek: 5,
    maxWeek: 7,
    size: 'Early Embryonic Stage',
    lengthCm: '0.4–1.3 cm',
    title: 'Neural Tube & Early Cardiac Rhythm',
    summary:
      'Major developmental pathways accelerate rapidly: the neural tube closes, limb buds begin forming, and early rhythmic cardiac activity starts circulating blood.',
    bodyChanges:
      'Progesterone and hCG climb sharply, which can bring waves of morning or evening nausea, breast tenderness, and more frequent urination.',
    nutritionTip: 'Try smaller protein-rich snacks with vitamin B6 and ginger tea for digestive comfort.',
    stageVisual: 'embryo',
  },
  {
    minWeek: 8,
    maxWeek: 10,
    size: 'Late Embryonic Stage',
    lengthCm: '1.6–3.1 cm',
    title: 'First Trimester Screening & Organ Foundations',
    summary:
      'Essential internal organs, fingers, toes, and facial contours take shape. By week 10, the embryonic period transitions into the fetal growth phase.',
    bodyChanges:
      'Blood volume increases steadily to nourish the developing placenta. Fatigue often peaks around weeks 8–10 before gradually lifting.',
    nutritionTip: 'Pair plant or animal iron sources with vitamin C-rich citrus or bell peppers.',
    stageVisual: 'embryo',
  },
  {
    minWeek: 11,
    maxWeek: 13,
    size: 'End of First Trimester',
    lengthCm: '4.1–7.4 cm',
    title: 'Completing the First Trimester',
    summary:
      'Reflex movements begin, vocal structures form, and the placenta takes over primary hormone production as you finish the first trimester.',
    bodyChanges:
      'For many people, early nausea begins easing and daily energy starts returning as hormone levels stabilize.',
    nutritionTip: 'Emphasize calcium (1,000 mg/day), vitamin D, and steady hydration.',
    stageVisual: 'early_fetus',
  },
  {
    minWeek: 14,
    maxWeek: 17,
    size: 'Early Second Trimester',
    lengthCm: '8.7–13.0 cm',
    title: 'Entering the Second Trimester',
    summary:
      'Facial muscles practice tiny expressions, skeletal cartilage begins ossifying into bone, and coordinated limb movements become more active.',
    bodyChanges:
      'Appetite typically improves and your center of gravity shifts gently as the uterus rises above the pelvis.',
    nutritionTip: 'Include omega-3 DHA (wild salmon, walnuts, chia) alongside iron-dense meals.',
    stageVisual: 'early_fetus',
  },
  {
    minWeek: 18,
    maxWeek: 21,
    size: 'Mid-Pregnancy Anatomy Milestone',
    lengthCm: '14.2–26.7 cm',
    title: 'Hearing Develops & Mid-Pregnancy Scan',
    summary:
      'Auditory structures mature enough to detect muffled sounds like your heartbeat and voice. Many parents feel their first subtle flutter movements around weeks 18–21.',
    bodyChanges:
      'Round ligament stretching or mild lower back tension may appear; supportive footwear and gentle stretching help.',
    nutritionTip: 'Prioritize 27 mg daily iron and magnesium-rich seeds to support muscle comfort.',
    stageVisual: 'mid_fetus',
  },
  {
    minWeek: 22,
    maxWeek: 26,
    size: 'Active Movement Stage',
    lengthCm: '27.8–35.6 cm',
    title: 'Rhythmic Sleep-Wake Cycles',
    summary:
      'Lungs develop branching airways, eyelids begin opening, and sleep-wake movement patterns become clearer each afternoon and evening.',
    bodyChanges:
      'You may notice mild ankle swelling after standing long hours or occasional Braxton Hicks practice tightenings.',
    nutritionTip: 'Stay hydrated with potassium-rich foods and steady complex carbohydrates.',
    stageVisual: 'mid_fetus',
  },
  {
    minWeek: 27,
    maxWeek: 31,
    size: 'Early Third Trimester',
    lengthCm: '36.6–41.1 cm',
    title: 'Entering the Third Trimester',
    summary:
      'Brain folds deepen rapidly, fat stores begin insulating skin, and kicks feel stronger and more recognizable—an ideal stage to log daily kick counts.',
    bodyChanges:
      'Smaller, more frequent meals can ease heartburn as the growing uterus lifts toward the diaphragm.',
    nutritionTip: 'Combine protein, fiber, and calcium at every snack to sustain steady third-trimester growth.',
    stageVisual: 'full_term',
  },
  {
    minWeek: 32,
    maxWeek: 36,
    size: 'Rapid Weight & Lung Maturation',
    lengthCm: '42.4–47.4 cm',
    title: 'Preparing for Birth & Positioning',
    summary:
      'Your baby practices rhythmic breathing movements, gains steady weight each week, and typically begins settling head-down toward the pelvis.',
    bodyChanges:
      'Pelvic pressure and sleep interruptions may increase; side-lying sleep with pillow support improves circulation.',
    nutritionTip: 'Focus on iron stores, vitamin K greens, and gentle hydration throughout the day.',
    stageVisual: 'full_term',
  },
  {
    minWeek: 37,
    maxWeek: 40,
    size: 'Full-Term Newborn Stage',
    lengthCm: '48.6–51.2 cm',
    title: 'Full Term: Ready to Meet Your Baby',
    summary:
      'Organ and respiratory maturity are complete. Your baby continues fine-tuning body temperature regulation and practicing sucking reflexes while awaiting labor.',
    bodyChanges:
      'Watch for regular tightening contractions, lower back rhythm, or fluid release, and keep your care team’s contact handy.',
    nutritionTip: 'Keep easy slow-release energy snacks, warm broths, and water close at hand.',
    stageVisual: 'full_term',
  },
  {
    minWeek: 41,
    maxWeek: 42,
    size: 'Late-Term Monitoring',
    lengthCm: '51.5 cm',
    title: "Late Term: What's Happening Inside Your Body",
    summary:
      'Reaching weeks 41–42 can feel surprising when you expected arrival earlier. Your care team monitors amniotic fluid and baby’s movements closely to keep both of you safe.',
    bodyChanges:
      'Continue tracking baby’s daily movement patterns and attend scheduled biophysical or non-stress checks.',
    nutritionTip: 'Rest often, stay well hydrated, and eat light nourishing meals to keep stamina high.',
    stageVisual: 'full_term',
  },
];

export function getPregnancyWeekDetail(weekNum: number): PregnancyWeekDetail {
  const safeWeek = Math.min(42, Math.max(1, Math.round(weekNum)));
  const trimester: 1 | 2 | 3 = safeWeek <= 13 ? 1 : safeWeek <= 27 ? 2 : 3;
  const anchor =
    WEEK_ANCHORS.find((a) => safeWeek >= a.minWeek && safeWeek <= a.maxWeek) ?? WEEK_ANCHORS[0];

  return {
    week: safeWeek,
    trimester,
    approxSize: anchor.size,
    lengthCm: anchor.lengthCm,
    title: anchor.title,
    summary: anchor.summary,
    bodyChanges: anchor.bodyChanges,
    nutritionTip: anchor.nutritionTip,
    stageVisual: anchor.stageVisual,
  };
}

export const PREGNANCY_TIPS = [
  {
    category: 'Pregnancy',
    title: 'Track Daily Movement & Rest',
    body: 'Noting daily energy, hydration, and gentle symptoms helps your clinician spot healthy patterns at every prenatal checkup.',
  },
  {
    category: 'Nutrition',
    title: 'Folate + Iron Foundation',
    body: 'Pair leafy greens, lentils, or eggs with citrus fruits to keep blood volume and early fetal development well supported.',
  },
  {
    category: 'Self-Care',
    title: 'Side-Lying Comfort & Hydration',
    body: 'Sipping water steadily across the day and resting with pillow support helps ease swelling and lower back tension.',
  },
];

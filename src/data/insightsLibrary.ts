import type { InsightArticle } from '../types';

export const INSIGHT_CATEGORIES = [
  'Cycle Syncing',
  'Everyday Wellness',
  'Reproductive Wellness',
  'Birth Control',
  'Fertility Insights',
  'Period Care',
  'Period Relief',
  'PMS Support',
  'Late Periods',
  'Ob-Gyn Advice',
] as const;

export const PREGNANCY_INSIGHT_CATEGORIES = [
  'Body Changes',
  'First Trimester Guide',
  'Nourishing Your Baby',
  'Pregnancy Symptoms',
  'Pregnancy Self-Care',
  'Labor Prep',
  'Postpartum Life',
  'Your Pregnancy Journey',
] as const;

export const NUTRITION_INSIGHT_CATEGORIES = [
  'Cravings',
  'Daily Nutrition',
  'Cycle-Based Nutrition',
  'Bloating & Digestion',
] as const;

export const INSIGHTS_LIBRARY: InsightArticle[] = [
  {
    id: 'sync-workouts-to-phases',
    title: 'How to Match Workouts to Each Cycle Phase',
    category: 'Cycle Syncing',
    tab: 'both',
    readMinutes: 4,
    summary:
      'Estrogen and progesterone shift your recovery speed, endurance, and perceived effort across the month. Here is how to train with your physiology rather than fighting it.',
    artStyle: 'waves',
    palette: { bgFrom: '#2F1F44', bgTo: '#191424', accent: '#A78BFA', secondary: '#EC2E7C' },
    sections: [
      {
        heading: 'Follicular & Ovulation: Build Strength and Speed',
        paragraphs: [
          'As estrogen climbs after menstruation ends, insulin sensitivity improves and muscle tissue repairs efficiently. Many people notice steadier stamina during tempo runs, swimming, or progressive strength sessions.',
          'Around ovulation, neuromuscular drive often peaks—making this a rewarding window for challenging compound lifts or high-energy group workouts, provided you warm up joints thoroughly.',
        ],
      },
      {
        heading: 'Luteal & Menstrual: Prioritize Control and Recovery',
        paragraphs: [
          'In the second half of your cycle, progesterone elevates resting heart rate and core temperature slightly. Shifting toward Pilates, steady-state walking, or moderate resistance keeps consistency high without burnout.',
        ],
        bullets: [
          'Days 1–5: Light walking, pelvic mobility, and restorative stretching.',
          'Days 6–13: Progressive strength training and aerobic intervals.',
          'Days 14–16: Peak power sessions with extra hydration.',
          'Days 17–28: Controlled strength, yoga, and earlier sleep wind-down.',
        ],
      },
    ],
    lunaPrompt: 'How should I adjust my workouts for my current cycle day and energy level?',
  },
  {
    id: 'follicular-nutrition-blueprint',
    title: 'Follicular Fuel: Foods That Support Rising Energy',
    category: 'Cycle Syncing',
    tab: 'both',
    readMinutes: 3,
    summary:
      'During the follicular phase, your body matures follicles and rebuilds iron stores. Light, colorful meals rich in folate, fermented cultures, and clean protein help you feel sharp.',
    artStyle: 'botanical',
    palette: { bgFrom: '#1C3529', bgTo: '#131D18', accent: '#4ADE80', secondary: '#A7F3D0' },
    sections: [
      {
        heading: 'Key Micronutrients After Your Period',
        paragraphs: [
          'Folate and vitamin B12 assist healthy cell division while bioavailable iron restores oxygen transport after menstrual bleeding. Pairing leafy greens or legumes with citrus boosts non-heme iron absorption naturally.',
        ],
        bullets: [
          'Asparagus, edamame, and baby spinach for folate.',
          'Pumpkin seeds and flax for plant lignans and zinc.',
          'Plain kefir, kimchi, or yogurt to support gut-hormone balance.',
        ],
      },
      {
        heading: 'Simple Plate Formula',
        paragraphs: [
          'Aim for half a plate of crisp greens or cruciferous vegetables, a palm-sized portion of quality protein, and slow-digesting complex grains topped with olive oil or avocado.',
        ],
      },
    ],
    lunaPrompt: 'What cycle-synced meals are best for my current phase and nutrient goals?',
  },
  {
    id: 'blood-sugar-hormone-harmony',
    title: 'Why Steady Blood Sugar Calms Hormone Swings',
    category: 'Cycle Syncing',
    tab: 'forYou',
    readMinutes: 4,
    summary:
      'Sharp glucose spikes can amplify afternoon fatigue, cravings, and luteal mood shifts. Small meal-order adjustments keep cortisol and energy noticeably steadier.',
    artStyle: 'harmony',
    palette: { bgFrom: '#3B281B', bgTo: '#1B1614', accent: '#FB923C', secondary: '#FDE68A' },
    sections: [
      {
        heading: 'Start With Fiber and Protein',
        paragraphs: [
          'Eating protein and fiber alongside carbohydrates slows gastric emptying and flattens post-meal glucose curves. A savory breakfast with eggs, Greek yogurt, or tofu often reduces late-afternoon sugar cravings.',
        ],
      },
      {
        heading: 'Evening Cravings in the Luteal Phase',
        paragraphs: [
          'Basal metabolic rate edges slightly upward before your period. Including complex carbohydrates like roasted sweet potato or oats at dinner supports serotonin production and deeper sleep.',
        ],
      },
    ],
    lunaPrompt: 'How can I keep my blood sugar and cravings steady this week?',
  },
  {
    id: 'sleep-rhythm-across-month',
    title: 'Why Your Sleep Changes Across Your Menstrual Cycle',
    category: 'Everyday Wellness',
    tab: 'forYou',
    readMinutes: 4,
    summary:
      'Noticing lighter sleep or warmer nights right before your period? Progesterone shifts thermoregulation and melatonin timing in predictable ways.',
    artStyle: 'orbit',
    palette: { bgFrom: '#1E2544', bgTo: '#131524', accent: '#818CF8', secondary: '#C4B5FD' },
    sections: [
      {
        heading: 'Temperature and REM Sleep',
        paragraphs: [
          'After ovulation, progesterone raises core body temperature by roughly 0.3–0.5°C. Because falling asleep relies on a gentle drop in core temperature, a cooler bedroom and breathable cotton bedding make a noticeable difference.',
        ],
      },
      {
        heading: 'Practical Wind-Down Habits',
        paragraphs: [
          'Consistency matters most during the final week of your cycle. Dimming overhead lights 60 minutes before bed and limiting late caffeine helps preserve deep restorative sleep.',
        ],
        bullets: [
          'Keep room temperature cool (around 18–20°C / 65–68°F).',
          'Get 10 minutes of natural morning light soon after waking.',
          'Consider magnesium-rich evening snacks like pumpkin seeds or tart cherry.',
        ],
      },
    ],
    lunaPrompt: 'Why is my sleep different in my current cycle phase and how can I improve it?',
  },
  {
    id: 'hydration-electrolytes-focus',
    title: 'Hydration, Bloating & Electrolytes: What Actually Works',
    category: 'Everyday Wellness',
    tab: 'forYou',
    readMinutes: 3,
    summary:
      'Drinking more water sounds counterintuitive when you feel bloated, yet adequate hydration paired with potassium and magnesium signals your body to release excess sodium.',
    artStyle: 'crest',
    palette: { bgFrom: '#18343C', bgTo: '#111B20', accent: '#38BDF8', secondary: '#7DD3FC' },
    sections: [
      {
        heading: 'Why Fluid Retention Happens',
        paragraphs: [
          'Fluctuating estrogen and progesterone influence aldosterone, a hormone that regulates salt and water balance. Mild water retention in the days leading up to menstruation is very common.',
        ],
      },
      {
        heading: 'Balanced Mineral Support',
        paragraphs: [
          'Focus on potassium-rich foods like avocado, cucumber, coconut water, and leafy greens while keeping ultra-processed salty snacks moderate during premenstrual days.',
        ],
      },
    ],
    lunaPrompt: 'How much water and electrolytes should I aim for today to reduce bloating?',
  },
  {
    id: 'understanding-hormonal-rhythm',
    title: 'Understanding Estrogen, Progesterone & LH Rhythms',
    category: 'Reproductive Wellness',
    tab: 'forYou',
    readMinutes: 5,
    summary:
      'Your cycle is a coordinated feedback loop between the hypothalamus, pituitary gland, and ovaries. Learning the four main hormone signals demystifies daily shifts in mood and energy.',
    artStyle: 'lotus',
    palette: { bgFrom: '#3B192E', bgTo: '#1A1219', accent: '#EC2E7C', secondary: '#F9A8D4' },
    sections: [
      {
        heading: 'The Four Hormonal Messengers',
        paragraphs: [
          'FSH encourages ovarian follicles to grow early in the cycle. Those follicles produce estrogen, thickening the uterine lining and boosting clarity and motivation.',
          'A sharp LH surge triggers ovulation. Afterward, the follicle becomes the corpus luteum and secretes progesterone—a calming hormone that supports the luteal phase.',
        ],
      },
      {
        heading: 'Why Tracking Patterns Helps',
        paragraphs: [
          'Recording just 2–3 cycles of symptoms, mood, and flow helps you spot your own personal baseline rather than relying on a textbook 28-day assumption.',
        ],
      },
    ],
    lunaPrompt: 'Can you explain what my hormones are doing right now in my current phase?',
  },
  {
    id: 'reproductive-checkup-checklist',
    title: 'Annual Reproductive Wellness Checkup Checklist',
    category: 'Reproductive Wellness',
    tab: 'forYou',
    readMinutes: 4,
    summary:
      'Walking into a wellness visit with organized cycle logs turns a brief appointment into an actionable conversation about your long-term health.',
    artStyle: 'bloom',
    palette: { bgFrom: '#32203A', bgTo: '#18141E', accent: '#E879F9', secondary: '#F0ABFC' },
    sections: [
      {
        heading: 'What to Bring to Your Appointment',
        paragraphs: [
          'Share your average cycle length, shortest and longest cycles over the past six months, flow intensity, and any recurring pain or spotting patterns.',
        ],
        bullets: [
          'Dates of your last 3–6 periods and any sudden length shifts.',
          'Notes on pain severity, clots, or fatigue affecting daily life.',
          'Questions about iron levels (ferritin), thyroid screening, or contraception.',
        ],
      },
    ],
    lunaPrompt: 'What cycle details should I prepare before my next doctor or Ob-Gyn checkup?',
  },
  {
    id: 'birth-control-overview',
    title: 'Choosing a Contraceptive Method That Fits Your Life',
    category: 'Birth Control',
    tab: 'forYou',
    readMinutes: 5,
    summary:
      'From copper IUDs to combined pills, patches, rings, and fertility awareness—compare how different options interact with your cycle and lifestyle.',
    artStyle: 'harmony',
    palette: { bgFrom: '#232C4A', bgTo: '#141724', accent: '#60A5FA', secondary: '#93C5FD' },
    sections: [
      {
        heading: 'Hormonal vs. Non-Hormonal Options',
        paragraphs: [
          'Combined hormonal methods regulate withdrawal bleeding and can reduce cramps or acne, while progestin-only and copper non-hormonal options serve people who prefer estrogen-free choices.',
        ],
      },
      {
        heading: 'Questions to Ask Your Clinician',
        paragraphs: [
          'Discuss migraine history, blood pressure, desired convenience, and how quickly fertility returns after stopping a method so your choice aligns with your goals.',
        ],
      },
    ],
    lunaPrompt: 'How do hormonal and non-hormonal birth control methods affect cycle tracking?',
  },
  {
    id: 'transitioning-off-pill',
    title: 'What to Expect When Stopping Hormonal Birth Control',
    category: 'Birth Control',
    tab: 'forYou',
    readMinutes: 4,
    summary:
      'It is normal for natural ovulation and cycle regularity to take 1–3 months to recalibrate after discontinuing hormonal contraception.',
    artStyle: 'orbit',
    palette: { bgFrom: '#2D213F', bgTo: '#171420', accent: '#C084FC', secondary: '#E9D5FF' },
    sections: [
      {
        heading: 'Give Your Cycle Time to Reset',
        paragraphs: [
          'After stopping the pill or ring, your brain and ovaries resume their natural signaling rhythm. Temporary shifts in cycle length, skin, or cervical mucus are common during the first few cycles.',
        ],
      },
      {
        heading: 'Supporting Nutrient Stores',
        paragraphs: [
          'Focus on whole foods rich in folate, B vitamins, magnesium, and zinc while logging daily symptoms so you can recognize your first true ovulatory cycle.',
        ],
      },
    ],
    lunaPrompt: 'How should I track my cycle while adjusting after stopping hormonal contraception?',
  },
  {
    id: 'fertile-window-explained',
    title: 'The 6-Day Fertile Window Explained Clearly',
    category: 'Fertility Insights',
    tab: 'both',
    readMinutes: 4,
    summary:
      'Ovulation itself lasts about 12–24 hours, yet your fertile window spans roughly six days. Understanding why helps whether you are planning pregnancy or simply learning your body.',
    artStyle: 'bloom',
    palette: { bgFrom: '#3E2718', bgTo: '#1C1512', accent: '#FB923C', secondary: '#FDBA74' },
    sections: [
      {
        heading: 'Why Fertility Peaks Before Ovulation',
        paragraphs: [
          'Fertile cervical fluid can nourish sperm for up to five days before an egg is released. That is why the 2–3 days leading up to and including ovulation carry the highest probability of conception.',
        ],
      },
      {
        heading: 'Combining Signals for Accuracy',
        paragraphs: [
          'Calendar estimates are a helpful starting point, and pairing them with basal body temperature or LH ovulation strips provides sharper confirmation of when ovulation actually occurred.',
        ],
      },
    ],
    lunaPrompt: 'Can you explain my current fertile window and ovulation estimate?',
  },
  {
    id: 'natural-fertility-nutrition',
    title: 'Preconception Nutrients: Folate, Choline & Iron',
    category: 'Fertility Insights',
    tab: 'forYou',
    readMinutes: 4,
    summary:
      'Egg maturation begins roughly 90 days before ovulation. Nourishing micronutrient stores early supports both cycle regularity and healthy early development.',
    artStyle: 'botanical',
    palette: { bgFrom: '#1C352E', bgTo: '#121C19', accent: '#34D399', secondary: '#6EE7B7' },
    sections: [
      {
        heading: 'Foundational Daily Nutrients',
        paragraphs: [
          'Clinicians commonly recommend at least 400 mcg of folate daily alongside iron, omega-3 DHA, vitamin D, and choline from foods like eggs, salmon, lentils, and leafy greens.',
        ],
      },
    ],
    lunaPrompt: 'Which foods help me hit my daily folate and iron targets naturally?',
  },
  {
    id: 'period-flow-what-is-normal',
    title: 'Period Flow & Color: What Is Normal and When to Check In',
    category: 'Period Care',
    tab: 'periods',
    readMinutes: 4,
    summary:
      'Bright crimson on heavier days and darker burgundy or brown at the start or finish of your period simply reflect how quickly blood oxidizes.',
    artStyle: 'lotus',
    palette: { bgFrom: '#42192A', bgTo: '#1C1216', accent: '#EC2E7C', secondary: '#FDA4AF' },
    sections: [
      {
        heading: 'Reading Color and Flow Changes',
        paragraphs: [
          'Light pink spotting often appears when small amounts of menstrual fluid mix with cervical mucus, whereas dark brown discharge at the end of bleeding is typically older lining clearing out.',
        ],
      },
      {
        heading: 'When to Speak With a Healthcare Provider',
        paragraphs: [
          'Reach out to a clinician if you soak through a pad or tampon every hour for multiple consecutive hours, pass clots larger than a quarter regularly, or experience dizziness and shortness of breath.',
        ],
      },
    ],
    lunaPrompt: 'What does my logged period flow pattern mean, and what signs should I watch for?',
  },
  {
    id: 'sustainable-period-care',
    title: 'Comparing Pads, Tampons, Cups & Period Underwear',
    category: 'Period Care',
    tab: 'periods',
    readMinutes: 3,
    summary:
      'Comfort, absorbency, and skin sensitivity vary from day 1 to day 5. Mixing breathable options across heavy and light days makes menstruation noticeably easier.',
    artStyle: 'crest',
    palette: { bgFrom: '#3B1E30', bgTo: '#1A1318', accent: '#F472B6', secondary: '#FBCFE8' },
    sections: [
      {
        heading: 'Matching Products to Flow Days',
        paragraphs: [
          'Silicone cups or discs offer up to 12 hours of leak protection on busy days, while organic cotton pads and moisture-wicking period underwear provide gentle comfort overnight or on spotting days.',
        ],
      },
    ],
    lunaPrompt: 'What are the best self-care habits during heavy flow days?',
  },
  {
    id: 'easing-cramps-evidence',
    title: 'Evidence-Based Ways to Ease Menstrual Cramps',
    category: 'Period Relief',
    tab: 'periods',
    readMinutes: 4,
    summary:
      'Cramps happen when prostaglandins signal uterine muscles to contract. Warmth, anti-inflammatory omega-3s, magnesium, and gentle movement all help dial down tension.',
    artStyle: 'pulse',
    palette: { bgFrom: '#451F2A', bgTo: '#1C1316', accent: '#FB7185', secondary: '#FDA4AF' },
    sections: [
      {
        heading: 'Heat, Movement, and Anti-Inflammatory Meals',
        paragraphs: [
          'Applying localized heat relaxes smooth muscle fibers and increases pelvic blood flow—often providing relief comparable to mild over-the-counter options for light to moderate discomfort.',
        ],
        bullets: [
          'Use a warm heating pad across the lower abdomen or lower back for 15–20 minutes.',
          'Sip fresh ginger or chamomile tea to calm prostaglandin activity.',
          'Try gentle cat-cow, child’s pose, or a slow 15-minute walk.',
        ],
      },
      {
        heading: 'Don’t Ignore Severe Pain',
        paragraphs: [
          'Period pain that regularly disrupts work, school, or sleep deserves a medical evaluation for conditions such as endometriosis or fibroids.',
        ],
      },
    ],
    lunaPrompt: 'What can I do today to naturally relieve menstrual cramps and lower back tension?',
  },
  {
    id: 'pms-calm-toolkit',
    title: 'A Practical PMS Toolkit for Luteal Week Calm',
    category: 'PMS Support',
    tab: 'periods',
    readMinutes: 4,
    summary:
      'Irritability, tender breasts, and energy dips in the week before your period are real physiological shifts—not a personal flaw. Small structural adjustments soften the week.',
    artStyle: 'waves',
    palette: { bgFrom: '#2C2248', bgTo: '#161422', accent: '#A78BFA', secondary: '#DDD6FE' },
    sections: [
      {
        heading: 'Nutrients Studied for PMS Relief',
        paragraphs: [
          'Adequate calcium, vitamin B6, and magnesium are consistently linked with calmer premenstrual mood and fewer headaches. Combining leafy greens, yogurt or fortified tofu, and seeds covers these bases smoothly.',
        ],
      },
      {
        heading: 'Protect Your Calendar Bandwidth',
        paragraphs: [
          'When you know your late luteal days are approaching, batching demanding errands earlier in the week and guarding 30 minutes of quiet evening time prevents overwhelm.',
        ],
      },
    ],
    lunaPrompt: 'How can I ease PMS mood shifts, bloating, and fatigue before my next period?',
  },
  {
    id: 'why-is-my-period-late',
    title: '7 Common Reasons a Period Arrives Later Than Expected',
    category: 'Late Periods',
    tab: 'periods',
    readMinutes: 4,
    summary:
      'Even regular cycles vary by 2 to 5 days occasionally. Travel, acute stress, illness, or intense training can all delay ovulation—which pushes your period back accordingly.',
    artStyle: 'orbit',
    palette: { bgFrom: '#312340', bgTo: '#18141E', accent: '#C084FC', secondary: '#F472B6' },
    sections: [
      {
        heading: 'Delayed Ovulation Delays Your Period',
        paragraphs: [
          'The luteal phase after ovulation is relatively consistent for each person (usually 11–16 days). When stress, poor sleep, or illness postpones ovulation by a few days, your period naturally arrives later.',
        ],
        bullets: [
          'High emotional or work stress raising cortisol.',
          'Recent viral illness, travel across time zones, or disrupted sleep.',
          'Sudden changes in exercise volume or under-eating.',
          'Pregnancy, thyroid shifts, or PCOS—worth checking if cycles stay >38 days.',
        ],
      },
    ],
    lunaPrompt: 'What causes a period to be a few days late and when should I take a test or see a doctor?',
  },
  {
    id: 'when-to-consult-obgyn',
    title: 'Cycle Red Flags Every Woman Should Know',
    category: 'Ob-Gyn Advice',
    tab: 'both',
    readMinutes: 4,
    summary:
      'Your menstrual cycle is considered a fifth vital sign. Knowing which patterns are normal variation versus worth clinical review empowers proactive care.',
    artStyle: 'pulse',
    palette: { bgFrom: '#233044', bgTo: '#141822', accent: '#38BDF8', secondary: '#A78BFA' },
    sections: [
      {
        heading: 'Signs Worth Bringing to Your Clinician',
        paragraphs: [
          'Consistent cycles between 21 and 35 days with manageable flow are generally typical for adults. Schedule a check-in if you notice persistent shifts outside your normal baseline.',
        ],
        bullets: [
          'Cycles consistently shorter than 21 days or longer than 35–38 days.',
          'Bleeding lasting longer than 7–8 days or frequent between-period spotting.',
          'Severe pelvic pain unresponsive to home care or pain during daily movement.',
          'Persistent exhaustion or pale skin that could point to low ferritin (iron stores).',
        ],
      },
    ],
    lunaPrompt: 'How can I tell if my cycle variation is normal or worth checking with an Ob-Gyn?',
  },
  {
    id: 'decoding-pregnancy-symptoms',
    title: 'Decoding Pregnancy Symptoms: What’s Normal, What’s Not',
    category: 'Pregnancy Symptoms',
    tab: 'pregnancy',
    readMinutes: 4,
    summary:
      'From early breast tenderness and fatigue to mild cramping—learn which shifts are common signs of rising progesterone and which deserve a quick call to your provider.',
    artStyle: 'lotus',
    palette: { bgFrom: '#3B1E2E', bgTo: '#191318', accent: '#F472B6', secondary: '#FDE68A' },
    sections: [
      {
        heading: 'Common Early Signals',
        paragraphs: [
          'Fatigue, mild bloating, tender breasts, and frequent urination are among the earliest signs of rising hCG and progesterone during the first trimester.',
        ],
        bullets: [
          'Mild pulling or stretching sensations in the lower abdomen as the uterus adjusts.',
          'Heightened sense of smell or sudden food aversions.',
          'Always call your provider for heavy bleeding, severe one-sided pain, fever, or sudden vision changes.',
        ],
      },
    ],
    lunaPrompt: 'Which of my logged pregnancy symptoms are typical for my current week?',
  },
  {
    id: 'pregnancy-nutrition-what-to-eat',
    title: 'Pregnancy Nutrition: What to Eat and Avoid for a Healthy You',
    category: 'Nourishing Your Baby',
    tab: 'pregnancy',
    readMinutes: 5,
    summary:
      'Build effortless prenatal meals centered around folate, iron, calcium, choline, and omega-3 DHA while navigating food safety guidelines calmly.',
    artStyle: 'botanical',
    palette: { bgFrom: '#1C3629', bgTo: '#121C17', accent: '#4ADE80', secondary: '#86EFAC' },
    sections: [
      {
        heading: 'Core Daily Prenatal Nutrients',
        paragraphs: [
          'Your blood volume increases significantly during pregnancy, raising daily needs for iron (27 mg), folate (600 mcg), calcium (1,000 mg), and protein.',
        ],
        bullets: [
          'Choose cooked low-mercury fish like salmon or sardines for DHA.',
          'Wash produce thoroughly and choose pasteurized dairy and fully cooked proteins.',
          'Keep hydrated with water, herbal infusions approved by your doctor, and broths.',
        ],
      },
    ],
    lunaPrompt: 'Can you suggest a prenatal meal plan tailored to my current gestational week?',
  },
  {
    id: 'understanding-discharge-pregnancy',
    title: 'Understanding Vaginal Discharge Changes in Pregnancy',
    category: 'Body Changes',
    tab: 'pregnancy',
    readMinutes: 3,
    summary:
      'Increased thin, milky discharge (leukorrhea) is a protective normal change driven by increased blood flow and estrogen during pregnancy.',
    artStyle: 'crest',
    palette: { bgFrom: '#2C233F', bgTo: '#16141F', accent: '#C084FC', secondary: '#F472B6' },
    sections: [
      {
        heading: 'Why Discharge Increases',
        paragraphs: [
          'Healthy leukorrhea helps shield the birth canal from infection. Breathable cotton underwear and avoiding scented washes help maintain natural balance.',
          'Contact your clinician if discharge becomes watery like leaking fluid, strong-smelling, green/gray, or accompanied by itching.',
        ],
      },
    ],
    lunaPrompt: 'What body changes are most common during my current trimester?',
  },
  {
    id: 'first-trimester-week-guide',
    title: 'First Trimester Roadmap: Scans, Labs & Daily Self-Care',
    category: 'First Trimester Guide',
    tab: 'pregnancy',
    readMinutes: 4,
    summary:
      'What happens at your first prenatal visit, which blood panels are typically checked, and simple ways to pace your energy through weeks 1 to 13.',
    artStyle: 'bloom',
    palette: { bgFrom: '#3E271E', bgTo: '#1A1412', accent: '#FB923C', secondary: '#FDBA74' },
    sections: [
      {
        heading: 'Preparing for Your First Checkup',
        paragraphs: [
          'Bring the date of your last menstrual period, any medications or supplements you take, and a list of questions for your care team.',
        ],
        bullets: [
          'Routine baseline checks often include blood type, iron/hemoglobin, thyroid, and immunity screening.',
          'Keep your ultrasound images and lab summaries organized inside My Reports.',
        ],
      },
    ],
    lunaPrompt: 'What should I expect and ask at my upcoming prenatal appointment?',
  },
  {
    id: 'prenatal-yoga-sleep-care',
    title: 'Prenatal Yoga & Improving Sleep Across Every Trimester',
    category: 'Pregnancy Self-Care',
    tab: 'pregnancy',
    readMinutes: 4,
    summary:
      'Gentle hip openers, side-lying pillow positioning, and calm evening breathing ease lower back discomfort and improve overnight rest.',
    artStyle: 'waves',
    palette: { bgFrom: '#252646', bgTo: '#141524', accent: '#818CF8', secondary: '#C4B5FD' },
    sections: [
      {
        heading: 'Gentle Movement & Restful Sleep',
        paragraphs: [
          'Short 15-minute mobility routines focusing on cat-cow, pelvic tilts, and shoulder release reduce tension without overheating. Placing a pillow between your knees while side-lying aligns the hips comfortably.',
        ],
      },
    ],
    lunaPrompt: 'What gentle stretches and sleep tips are safe for my current trimester?',
  },
  {
    id: 'labor-prep-third-trimester',
    title: 'Third Trimester Maternity Care & Getting Ready for Labor',
    category: 'Labor Prep',
    tab: 'pregnancy',
    readMinutes: 5,
    summary:
      'From hospital bag essentials and breathing techniques to understanding early vs. active contractions—prepare with calm clarity.',
    artStyle: 'harmony',
    palette: { bgFrom: '#3B1F30', bgTo: '#181319', accent: '#EC2E7C', secondary: '#F9A8D4' },
    sections: [
      {
        heading: 'Packing & Birth Preferences',
        paragraphs: [
          'Reviewing pain-management options, skin-to-skin preferences, and comfort tools with your partner and clinician ahead of week 36 reduces last-minute stress.',
        ],
      },
    ],
    lunaPrompt: 'How can I prepare calmly for labor and delivery in my third trimester?',
  },
  {
    id: 'postpartum-recovery-basics',
    title: 'Postpartum Recovery & Newborn Sleep Safety Essentials',
    category: 'Postpartum Life',
    tab: 'pregnancy',
    readMinutes: 4,
    summary:
      'The fourth trimester is a vital healing window. Plan nourishing warm meals, pelvic floor recovery, and safe newborn sleep habits in advance.',
    artStyle: 'orbit',
    palette: { bgFrom: '#1E333B', bgTo: '#121A1F', accent: '#38BDF8', secondary: '#A7F3D0' },
    sections: [
      {
        heading: 'Supporting Fourth-Trimester Healing',
        paragraphs: [
          'Stocking iron-rich freezer soups, setting up a hydration station, and lining up help for household chores lets you focus on bonding and physical recovery.',
        ],
      },
    ],
    lunaPrompt: 'What are the most helpful ways to prepare for postpartum recovery?',
  },
  {
    id: 'finding-pregnancy-zen',
    title: 'Finding Your Pregnancy Zen: Calming Everyday Anxiety',
    category: 'Your Pregnancy Journey',
    tab: 'pregnancy',
    readMinutes: 3,
    summary:
      'Pregnancy brings joyful anticipation alongside completely normal moments of worry. Grounding habits and trusted information keep stress manageable.',
    artStyle: 'pulse',
    palette: { bgFrom: '#2F2142', bgTo: '#17141F', accent: '#A78BFA', secondary: '#F472B6' },
    sections: [
      {
        heading: 'Simple Daily Grounding',
        paragraphs: [
          'Limit late-night symptom searching, write questions down for your Ob-Gyn or midwife, and take five slow belly breaths whenever overwhelm rises.',
        ],
      },
    ],
    lunaPrompt: 'Can you share a calming check-in routine for my pregnancy journey?',
  },
  {
    id: 'why-hormones-trigger-cravings',
    title: 'Why Late-Luteal Sugar Cravings Happen & Smart Swaps',
    category: 'Cravings',
    tab: 'nutrition',
    readMinutes: 3,
    summary:
      'Rising progesterone and shifting serotonin before your period naturally pull you toward fast carbohydrates. Pairing slow carbs with magnesium satisfies cravings without energy crashes.',
    artStyle: 'bloom',
    palette: { bgFrom: '#3E2232', bgTo: '#1A1318', accent: '#F472B6', secondary: '#FDE68A' },
    sections: [
      {
        heading: 'Work With Your Cravings, Not Against Them',
        paragraphs: [
          'Your resting energy burn rises slightly in the week before menstruation. Restricting food often intensifies evening cravings, whereas eating enough protein and complex carbs at lunch keeps appetite calm.',
        ],
        bullets: [
          '75% dark chocolate with pumpkin seeds for magnesium and crunch.',
          'Greek yogurt with berries and cinnamon for steady sweetness.',
          'Roasted sweet potato or warm oats at dinner to support evening serotonin.',
        ],
      },
    ],
    lunaPrompt: 'What smart snacks can help calm my cravings today while staying within my calorie goal?',
  },
  {
    id: 'protein-first-daily-nutrition',
    title: 'Building a Balanced Plate: Protein, Fiber & Healthy Fats',
    category: 'Daily Nutrition',
    tab: 'nutrition',
    readMinutes: 4,
    summary:
      'Hitting your macro goals does not require complicated tracking. A simple visual plate rhythm keeps energy, skin, and hormones thriving all day.',
    artStyle: 'botanical',
    palette: { bgFrom: '#1C3629', bgTo: '#121C17', accent: '#4ADE80', secondary: '#A7F3D0' },
    sections: [
      {
        heading: 'The 3-Part Everyday Plate',
        paragraphs: [
          'Start with a palm-sized protein anchor (25–30g), add two fistfuls of colorful vegetables for micronutrients and gut fiber, and finish with slow-digesting grains plus olive oil, avocado, or seeds.',
        ],
      },
    ],
    lunaPrompt: 'How can I hit my daily protein and fiber goals easily with my diet preference?',
  },
  {
    id: 'cycle-based-nutrition-guide',
    title: 'Cycle-Based Nutrition: What to Eat in All 4 Phases',
    category: 'Cycle-Based Nutrition',
    tab: 'nutrition',
    readMinutes: 5,
    summary:
      'From iron-rich warmth during menstruation to cruciferous greens in follicular week and magnesium-packed bowls before your period—see how food syncs with your hormones.',
    artStyle: 'harmony',
    palette: { bgFrom: '#2F2142', bgTo: '#17141F', accent: '#A78BFA', secondary: '#4ADE80' },
    sections: [
      {
        heading: 'Four Phases, Four Gentle Focuses',
        paragraphs: [
          'Aligning small grocery choices with each week of your cycle makes micronutrient replenishment feel natural rather than rigid.',
        ],
        bullets: [
          'Menstrual: Iron, vitamin C, warm ginger, and soothing broths.',
          'Follicular: Folate-rich greens, sprouted grains, and fermented cultures.',
          'Ovulation: Antioxidant berries, fiber, and hydrating cucumber or citrus.',
          'Luteal: Magnesium, calcium, B6, and slow-release complex carbs.',
        ],
      },
    ],
    lunaPrompt: 'Which specific foods should I prioritize for my current cycle phase this week?',
  },
  {
    id: 'soothing-bloating-and-digestion',
    title: 'Calming Bloating & Supporting Comfortable Digestion',
    category: 'Bloating & Digestion',
    tab: 'nutrition',
    readMinutes: 4,
    summary:
      'Progesterone slows gut motility slightly before your period, which can leave you feeling puffy. Warm meals, potassium, and mindful meal spacing bring rapid relief.',
    artStyle: 'crest',
    palette: { bgFrom: '#18343C', bgTo: '#111B20', accent: '#38BDF8', secondary: '#7DD3FC' },
    sections: [
      {
        heading: 'Gentle Habits for a Calm Gut',
        paragraphs: [
          'Choosing cooked vegetables over icy raw salads on sensitive days, sipping warm peppermint or ginger tea, and walking 10 minutes after dinner gently stimulate comfortable digestion.',
        ],
      },
    ],
    lunaPrompt: 'What foods and drinks help reduce bloating and water retention quickly?',
  },
];

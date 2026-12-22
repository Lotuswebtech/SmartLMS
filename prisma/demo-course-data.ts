/** Shared demo course content for local seed and production demo seed. */

export const DEMO_PASSWORD = "ChangeMe123!";

export const DEMO_IDS = {
  categoryCulture: "seed_cat_culture",
  categoryHistory: "seed_cat_history",
  categoryLanguage: "seed_cat_language",
  course: "seed_course_heritage",
  moduleLiving: "seed_mod_living",
  moduleFestivals: "seed_mod_festivals",
  moduleCheck: "seed_mod_check",
  lessonIntroVideo: "seed_lesson_intro_video",
  lessonIntroReading: "seed_lesson_intro_reading",
  lessonDiwaliVideo: "seed_lesson_diwali_video",
  lessonDiwaliReading: "seed_lesson_diwali_reading",
  lessonLightsVideo: "seed_lesson_lights_video",
  lessonRecap: "seed_lesson_recap",
  lessonQuiz: "seed_lesson_quiz",
  quiz: "seed_quiz_heritage",
} as const;

export const DEMO_CATEGORIES = [
  {
    id: DEMO_IDS.categoryCulture,
    slug: "culture",
    name: "Culture",
    description: "Traditions, arts, and everyday practice.",
    position: 0,
  },
  {
    id: DEMO_IDS.categoryHistory,
    slug: "history",
    name: "History",
    description: "People, places, and events.",
    position: 1,
  },
  {
    id: DEMO_IDS.categoryLanguage,
    slug: "language",
    name: "Language",
    description: "Reading and language study.",
    position: 2,
  },
] as const;

export type DemoOption = { id: string; text: string };

export type DemoQuestion = {
  id: string;
  position: number;
  text: string;
  options: DemoOption[];
  correctOptionId: string;
  explanation: string;
};

export const DEMO_QUESTIONS: DemoQuestion[] = [
  {
    id: "seed_hq1",
    position: 0,
    text: "What does Diwali primarily celebrate?",
    options: [
      { id: "hq1a", text: "The triumph of light over darkness and good over evil" },
      { id: "hq1b", text: "The start of the monsoon season" },
      { id: "hq1c", text: "A harvest tax holiday only" },
      { id: "hq1d", text: "A single temple dedication in one city" },
    ],
    correctOptionId: "hq1a",
    explanation: "Diwali is widely known as a festival of lights, marking light over darkness and good over evil.",
  },
  {
    id: "seed_hq2",
    position: 1,
    text: "Which story is commonly linked to Diwali in many regions of India?",
    options: [
      { id: "hq2a", text: "The return of Rama and Sita after exile" },
      { id: "hq2b", text: "The founding of the Indus Valley cities" },
      { id: "hq2c", text: "The first voyage of Vasco da Gama" },
      { id: "hq2d", text: "The writing of the Constitution of India" },
    ],
    correctOptionId: "hq2a",
    explanation: "Many communities connect Diwali with the joyous return of Rama and Sita, welcomed with lamps.",
  },
  {
    id: "seed_hq3",
    position: 2,
    text: "What are the small clay oil lamps used during Diwali called?",
    options: [
      { id: "hq3a", text: "Diyas" },
      { id: "hq3b", text: "Torii" },
      { id: "hq3c", text: "Menorahs" },
      { id: "hq3d", text: "Kites" },
    ],
    correctOptionId: "hq3a",
    explanation: "Families light rows of diyas to welcome light, purity, and good fortune.",
  },
  {
    id: "seed_hq4",
    position: 3,
    text: "Hinduism is best described as:",
    options: [
      { id: "hq4a", text: "A living tradition with diverse practices, stories, and philosophies" },
      { id: "hq4b", text: "A single fixed rulebook with no regional variation" },
      { id: "hq4c", text: "Only a language course" },
      { id: "hq4d", text: "A modern invention from the 1900s" },
    ],
    correctOptionId: "hq4a",
    explanation: "Hindu traditions span many regions, languages, and paths while sharing overlapping themes and stories.",
  },
  {
    id: "seed_hq5",
    position: 4,
    text: "On this learning platform, when can a student earn a course certificate?",
    options: [
      { id: "hq5a", text: "After reaching the progress threshold and passing every required quiz" },
      { id: "hq5b", text: "Immediately after signing up" },
      { id: "hq5c", text: "Only if they pay a fee" },
      { id: "hq5d", text: "Only after completing every optional lesson twice" },
    ],
    correctOptionId: "hq5a",
    explanation: "SmartLMS issues one certificate when progress meets the threshold and required quizzes are passed.",
  },
];

export const DEMO_COURSE = {
  slug: "living-hindu-heritage",
  title: "Living Hindu Heritage: Stories, Festivals & Light",
  summary:
    "A short, free intro course with videos and readings on Hindu traditions and the festival of Diwali — then a quick quiz.",
  description: [
    "<p>Welcome to a sample course from the Hindu Heritage Foundation of America. This course is designed so you can experience how SmartLMS works: watch short videos, read a few pages, and take a multiple-choice quiz.</p>",
    "<p>You will explore how Hindu traditions are lived through story and celebration, with a special focus on Diwali — the festival of lights. Lessons are open in any order. When you complete enough of the course and pass the required quiz, you can earn a certificate.</p>",
  ].join(""),
  learningOutcomes: [
    "Describe Hinduism as a living, diverse tradition",
    "Explain the main themes behind Diwali celebrations",
    "Recognize common Diwali practices such as lighting diyas",
    "Complete a short quiz to check your understanding",
  ],
  teacher: {
    email: "teacher@smartlms.local",
    name: "Ananya Mehta",
    bio: "Educator and cultural guide with the Hindu Heritage Foundation of America. Focused on accessible introductions to festivals, stories, and everyday practice.",
  },
  modules: [
    {
      id: DEMO_IDS.moduleLiving,
      title: "Living traditions",
      position: 0,
      lessons: [
        {
          id: DEMO_IDS.lessonIntroVideo,
          title: "Hinduism: an introduction (video)",
          type: "VIDEO" as const,
          position: 0,
          videoUrl: "https://www.youtube.com/watch?v=WhTpJxlJi2I",
          videoProvider: "YOUTUBE" as const,
          estimatedMinutes: 10,
        },
        {
          id: DEMO_IDS.lessonIntroReading,
          title: "How to learn with this course",
          type: "READING" as const,
          position: 1,
          estimatedMinutes: 4,
          bodyHtml: [
            "<p>Each module holds lessons: video, reading, or a quiz. Progress is tracked when you finish a lesson. A video lesson is complete when you watch most of it; a reading completes when you finish the page.</p>",
            "<p>This course uses public educational videos so you can see a real player, syllabus, and certificate path — the same tools teachers use when they publish their own courses.</p>",
          ].join(""),
        },
      ],
    },
    {
      id: DEMO_IDS.moduleFestivals,
      title: "Festival of lights",
      position: 1,
      lessons: [
        {
          id: DEMO_IDS.lessonDiwaliVideo,
          title: "A look at the history of Diwali (video)",
          type: "VIDEO" as const,
          position: 0,
          videoUrl: "https://www.youtube.com/watch?v=HrrW3rO51ak",
          videoProvider: "YOUTUBE" as const,
          estimatedMinutes: 3,
        },
        {
          id: DEMO_IDS.lessonDiwaliReading,
          title: "Themes of Diwali",
          type: "READING" as const,
          position: 1,
          estimatedMinutes: 5,
          bodyHtml: [
            "<p>Diwali (Deepavali) is celebrated across many communities. Common themes include light over darkness, knowledge over ignorance, and the sweetness of friendship and new beginnings.</p>",
            "<p>In many regions, the story of Rama and Sita returning home is remembered with lamps lining streets and windows. Families clean their homes, create rangoli patterns, share sweets, and welcome guests.</p>",
            "<p>Practices vary by family and region — that variety is part of living Hindu heritage.</p>",
          ].join(""),
        },
        {
          id: DEMO_IDS.lessonLightsVideo,
          title: "What is Diwali? (video)",
          type: "VIDEO" as const,
          position: 2,
          videoUrl: "https://www.youtube.com/watch?v=VtMwjW6Gzqs",
          videoProvider: "YOUTUBE" as const,
          estimatedMinutes: 4,
        },
      ],
    },
    {
      id: DEMO_IDS.moduleCheck,
      title: "Check your understanding",
      position: 2,
      lessons: [
        {
          id: DEMO_IDS.lessonRecap,
          title: "Before the quiz",
          type: "READING" as const,
          position: 0,
          estimatedMinutes: 2,
          bodyHtml:
            "<p>The next lesson is a required quiz. You need at least 70% to pass. Passing required quizzes is part of earning a certificate on SmartLMS.</p>",
        },
        {
          id: DEMO_IDS.lessonQuiz,
          title: "Heritage & Diwali quiz",
          type: "QUIZ" as const,
          position: 1,
          estimatedMinutes: 8,
        },
      ],
    },
  ],
} as const;

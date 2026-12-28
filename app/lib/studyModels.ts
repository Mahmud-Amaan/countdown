import type { StudyModel } from "./types";

export const STUDY_MODELS: StudyModel[] = [
  {
    id: "hour-architecture",
    name: "1-Hour Session Architecture",
    tagline: "5m Setup · 25m · 2m · 25m · 3m Eval",
    focusMinutes: 50,
    breakMinutes: 2,
    description:
      "Built on the 3 Mechanisms of Concentration: Anticipation (clear objective), Progress (centered sprints), and Feedback (final evaluation + reward).",
    bestFor: "High-retention 1-hour study blocks with zero drift",
    steps: [
      "1st–5th min: Establish clear objective & open distraction register.",
      "1st Pomodoro (25m) -> 2-min break -> 2nd Pomodoro (25m).",
      "Final 3m: Evaluation + Reward.",
    ],
    phases: [
      { id: "p-setup", label: "Objective & Distraction Register", minutes: 5, kind: "setup" },
      { id: "p-pomo1", label: "1st Pomodoro", minutes: 25, kind: "focus" },
      { id: "p-brk1", label: "2-Min Reset", minutes: 2, kind: "break" },
      { id: "p-pomo2", label: "2nd Pomodoro", minutes: 25, kind: "focus" },
      { id: "p-eval", label: "Final Evaluation + Reward", minutes: 3, kind: "eval" },
    ],
  },
  {
    id: "pomodoro",
    name: "Pomodoro",
    tagline: "25m Focus · 5m Break",
    focusMinutes: 25,
    breakMinutes: 5,
    description:
      "Short, high-intensity sprints that lower the psychological barrier to starting and prevent mental fatigue.",
    bestFor: "Starting when you feel resistance, problem sets, flashcards",
    steps: [
      "Pick one concrete task before starting.",
      "Work 25 minutes with zero context switching.",
      "Take a true 5-minute break away from screens.",
    ],
  },
  {
    id: "deep-work",
    name: "Deep Work",
    tagline: "50m Focus · 10m Break",
    focusMinutes: 50,
    breakMinutes: 10,
    description:
      "Cal Newport-inspired extended immersion block for cognitively demanding learning and synthesis.",
    bestFor: "Past papers, essay writing, complex math/science chapters",
    steps: [
      "Put phone in another room and close extra tabs.",
      "Commit to 50 minutes of single-threaded focus.",
      "Use the 10-minute break to walk or hydrate.",
    ],
  },
  {
    id: "ultradian",
    name: "Ultradian 90/20",
    tagline: "90m Focus · 20m Rest",
    focusMinutes: 90,
    breakMinutes: 20,
    description:
      "Aligned with your brain's natural 90-minute ultradian rhythm for peak alertness followed by recovery.",
    bestFor: "Mock exams, full-chapter mastery, deep coding/research",
    steps: [
      "Ride the 90-minute wave without checking the clock.",
      "Take a full 20-minute non-sleep deep rest or walk.",
    ],
  },
  {
    id: "rule-52-17",
    name: "52 / 17 Rule",
    tagline: "52m Focus · 17m Recharge",
    focusMinutes: 52,
    breakMinutes: 17,
    description:
      "Data-backed cadence balancing sustained output with deliberate, guilt-free recovery.",
    bestFor: "All-day exam prep without afternoon burnout",
    steps: [
      "Sprint for 52 minutes with clear deliverables.",
      "Step away completely for 17 minutes.",
    ],
  },
  {
    id: "feynman",
    name: "Feynman Method",
    tagline: "30m Teach-Back · 5m Review",
    focusMinutes: 30,
    breakMinutes: 5,
    description:
      "Learn by explaining a concept in plain language as if teaching a 12-year-old, exposing gaps immediately.",
    bestFor: "Conceptual subjects, physics, biology, definitions",
    steps: [
      "Write the concept at the top of a blank page.",
      "Explain it simply without jargon.",
      "Spot gaps, return to source, and simplify again.",
    ],
  },
  {
    id: "active-recall",
    name: "Active Recall / Blurting",
    tagline: "20m Blurt · 5m Check",
    focusMinutes: 20,
    breakMinutes: 5,
    description:
      "Force your brain to retrieve information from memory before looking at notes — 3x more effective than rereading.",
    bestFor: "Memorization, formulas, history dates, SSC revision",
    steps: [
      "Close your book and write everything you remember.",
      "Open notes in a different color pen and fill missing gaps.",
    ],
    phases: [
      { id: "ar-blurt", label: "Blurting (No Notes)", minutes: 20, kind: "focus" },
      { id: "ar-check", label: "Check & Fill Gaps", minutes: 5, kind: "eval" },
    ],
  },
  {
    id: "exam-mock",
    name: "SSC Mock & Review",
    tagline: "60m Exam · 10m Rest · 20m Audit",
    focusMinutes: 60,
    breakMinutes: 10,
    description:
      "Simulate real exam pressure, decompress, then audit every mistake while memory is fresh.",
    bestFor: "Past papers, timed MCQ/CQ practice",
    steps: [
      "60m strict timed mock without looking at solutions.",
      "10m mental reset.",
      "20m error log & weak-topic audit.",
    ],
    phases: [
      { id: "ex-mock", label: "Timed Mock", minutes: 60, kind: "focus" },
      { id: "ex-rest", label: "Decompress", minutes: 10, kind: "break" },
      { id: "ex-audit", label: "Error Audit", minutes: 20, kind: "eval" },
    ],
  },
];

export const MOTIVATIONS: { quote: string; author: string }[] = [
  {
    quote: "You don't need to feel ready to start. Starting creates the readiness.",
    author: "Action Principle",
  },
  {
    quote: "Discipline is choosing between what you want now and what you want most.",
    author: "Abraham Lincoln",
  },
  {
    quote: "One focused hour today beats five distracted hours tomorrow.",
    author: "Deep Work",
  },
  {
    quote: "Amateurs wait for inspiration. Professionals sit down and begin.",
    author: "Steven Pressfield",
  },
  {
    quote: "Small daily improvements over time lead to stunning results.",
    author: "Robin Sharma",
  },
  {
    quote: "The pain of discipline is temporary; the pride of preparation stays.",
    author: "Focus Mindset",
  },
  {
    quote: "Don't break the chain. Just win this single block.",
    author: "Jerry Seinfeld",
  },
];

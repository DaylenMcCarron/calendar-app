import { Resolution } from "./types";

export const RESOLUTIONS: Resolution[] = [
  {
    id: "year-progress",
    title: "2026 Progress",
    description: "How much of 2026 is complete",
    type: "year-progress",
    icon: "Calendar",
    config: { type: "year-progress" },
  },
  {
    id: "break-habit",
    title: "Break Habit",
    description: "Only 20 times allowed in 2026",
    type: "limited-counter",
    icon: "Ban",
    config: {
      type: "limited-counter",
      maxCount: 20,
      recoveryDays: 7,
    },
  },
  {
    id: "no-x",
    title: "No X",
    description: "Zero tolerance - one slip and it's failed",
    type: "binary-tracker",
    icon: "ShieldX",
    config: { type: "binary-tracker" },
  },
  {
    id: "savings",
    title: "Save ₹5 Lacs",
    description: "Track investments and savings",
    type: "investment-tracker",
    icon: "PiggyBank",
    config: {
      type: "investment-tracker",
      targetAmount: 500000,
    },
  },
  {
    id: "music-theory",
    title: "Learn Music Theory",
    description: "Master barre chords and guitar theory",
    type: "checklist",
    icon: "Music",
    config: {
      type: "checklist",
      items: [
        "Major Barre Chords (E shape)",
        "Major Barre Chords (A shape)",
        "Minor Barre Chords (E shape)",
        "Minor Barre Chords (A shape)",
        "7th Chords",
        "Major Scale",
        "Minor Scale",
        "Pentatonic Scale",
        "Circle of Fifths",
        "Chord Progressions",
      ],
    },
  },
  {
    id: "instagram",
    title: "5K Instagram Followers",
    description: "Grow to 5,000 followers",
    type: "numeric-goal",
    icon: "Instagram",
    config: {
      type: "numeric-goal",
      target: 5000,
      unit: "followers",
    },
  },
  {
    id: "project-launch",
    title: "Launch Project",
    description: "Ship a complete project",
    type: "subtask-manager",
    icon: "Rocket",
    config: { type: "subtask-manager" },
  },
  {
    id: "dates",
    title: "Plan 20 Dates",
    description: "Create memorable date experiences",
    type: "activity-list",
    icon: "Heart",
    config: {
      type: "activity-list",
      targetCount: 20,
    },
  },
  {
    id: "vocab",
    title: "Improve Vocab & Conversation",
    description: "Weekly tasks to improve communication",
    type: "recurring-tasks",
    icon: "MessageSquare",
    config: {
      type: "recurring-tasks",
      frequency: "weekly",
    },
  },
  {
    id: "calisthenics",
    title: "Master 2 Calisthenics",
    description: "Achieve mastery in 2 exercises",
    type: "manual-progress",
    icon: "Dumbbell",
    config: {
      type: "manual-progress",
      items: ["Exercise 1", "Exercise 2"],
    },
  },
  {
    id: "watch-time",
    title: "600 Hours Watch Time",
    description: "Track daily content consumption",
    type: "time-logger",
    icon: "Clock",
    config: {
      type: "time-logger",
      targetHours: 600,
    },
  },
];

export const getResolution = (id: string): Resolution | undefined => {
  return RESOLUTIONS.find((r) => r.id === id);
};

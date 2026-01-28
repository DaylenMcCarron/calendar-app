export type ResolutionType =
  | "year-progress"
  | "limited-counter"
  | "binary-tracker"
  | "investment-tracker"
  | "checklist"
  | "numeric-goal"
  | "subtask-manager"
  | "activity-list"
  | "recurring-tasks"
  | "manual-progress"
  | "time-logger";

export interface Resolution {
  id: string;
  title: string;
  description: string;
  type: ResolutionType;
  icon: string;
  config: ResolutionConfig;
}

export type ResolutionConfig =
  | YearProgressConfig
  | LimitedCounterConfig
  | BinaryTrackerConfig
  | InvestmentTrackerConfig
  | ChecklistConfig
  | NumericGoalConfig
  | SubtaskManagerConfig
  | ActivityListConfig
  | RecurringTasksConfig
  | ManualProgressConfig
  | TimeLoggerConfig;

export interface YearProgressConfig {
  type: "year-progress";
}

export interface LimitedCounterConfig {
  type: "limited-counter";
  maxCount: number;
  recoveryDays: number;
}

export interface BinaryTrackerConfig {
  type: "binary-tracker";
}

export interface InvestmentTrackerConfig {
  type: "investment-tracker";
  targetAmount: number;
}

export interface ChecklistConfig {
  type: "checklist";
  items: string[];
  editable?: boolean;
}

export interface NumericGoalConfig {
  type: "numeric-goal";
  target: number;
  unit: string;
}

export interface SubtaskManagerConfig {
  type: "subtask-manager";
}

export interface ActivityListConfig {
  type: "activity-list";
  targetCount: number;
}

export interface RecurringTasksConfig {
  type: "recurring-tasks";
  frequency: "daily" | "weekly" | "monthly";
}

export interface ManualProgressConfig {
  type: "manual-progress";
  items: string[];
}

export interface TimeLoggerConfig {
  type: "time-logger";
  targetHours: number;
}

// Database entry types
export interface Entry {
  id?: number;
  resolutionId: string;
  date: string; // ISO date string
  value: number;
  notes?: string;
  createdAt: string;
}

export interface Investment {
  id?: number;
  resolutionId: string;
  category: string;
  subCategory?: string;
  name: string;
  originalValue: number;
  currentValue: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResolutionStatus {
  id?: number;
  resolutionId: string;
  status: "active" | "completed" | "failed";
  completedAt?: string;
}

export interface Subtask {
  id?: number;
  resolutionId: string;
  parentId?: number;
  title: string;
  completed: boolean;
  order: number;
  createdAt: string;
}

export interface ChecklistItem {
  id?: number;
  resolutionId: string;
  itemKey: string;
  title?: string; // Custom title for editable checklists
  completed: boolean;
  completedAt?: string;
  isCustom?: boolean; // true if added by user
}

export interface ActivityItem {
  id?: number;
  resolutionId: string;
  title: string;
  status: "pending" | "done" | "failed";
  createdAt: string;
  completedAt?: string;
}

export interface RecurringTask {
  id?: number;
  resolutionId: string;
  title: string;
  monthIndex: number; // 0-11 for Jan-Dec
  weekIndex: number; // 0-3 for weeks in month
  createdAt: string;
}

export interface RecurringTaskCompletion {
  id?: number;
  taskId: number;
  date: string;
  completed: boolean;
}

export interface ManualProgressItem {
  id?: number;
  resolutionId: string;
  itemKey: string;
  progress: number; // 0-100
  updatedAt: string;
}

export interface Settings {
  key: string;
  value: string;
}

export interface Notification {
  id?: number;
  resolutionId: string;
  title: string;
  time: string; // HH:mm format
  enabled: boolean;
  days: number[]; // 0-6 (Sunday-Saturday)
}

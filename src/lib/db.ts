import Dexie, { type EntityTable } from "dexie";
import {
  Entry,
  Investment,
  Subtask,
  ChecklistItem,
  ActivityItem,
  RecurringTask,
  RecurringTaskCompletion,
  ManualProgressItem,
  Settings,
  Notification,
  ResolutionStatus,
} from "./types";

const db = new Dexie("NY2026Database") as Dexie & {
  entries: EntityTable<Entry, "id">;
  investments: EntityTable<Investment, "id">;
  subtasks: EntityTable<Subtask, "id">;
  checklistItems: EntityTable<ChecklistItem, "id">;
  activityItems: EntityTable<ActivityItem, "id">;
  recurringTasks: EntityTable<RecurringTask, "id">;
  recurringTaskCompletions: EntityTable<RecurringTaskCompletion, "id">;
  manualProgress: EntityTable<ManualProgressItem, "id">;
  settings: EntityTable<Settings, "key">;
  notifications: EntityTable<Notification, "id">;
  resolutionStatuses: EntityTable<ResolutionStatus, "id">;
};

db.version(2).stores({
  entries: "++id, resolutionId, date, createdAt",
  investments: "++id, resolutionId, category, createdAt",
  subtasks: "++id, resolutionId, parentId, order",
  checklistItems: "++id, resolutionId, itemKey",
  activityItems: "++id, resolutionId, status, createdAt",
  recurringTasks: "++id, resolutionId, monthIndex, weekIndex",
  recurringTaskCompletions: "++id, taskId, date",
  manualProgress: "++id, resolutionId, itemKey",
  settings: "key",
  notifications: "++id, resolutionId",
  resolutionStatuses: "++id, resolutionId",
});

export { db };

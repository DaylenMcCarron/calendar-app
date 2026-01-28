"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { ProgressBar, Button, Input, Modal } from "@/components/ui";
import { useState, useSyncExternalStore } from "react";
import { Plus, Check, Trash2, Calendar, Sparkles, Pencil, ChevronDown, ChevronRight } from "lucide-react";

const emptySubscribe = () => () => {};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

interface RecurringTasksTrackerProps {
  resolutionId: string;
}

export function RecurringTasksTracker({ resolutionId }: RecurringTasksTrackerProps) {
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<{ monthIndex: number; weekIndex: number; title: string } | null>(null);
  const [newTask, setNewTask] = useState("");
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const [expandedMonths, setExpandedMonths] = useState<Set<number>>(new Set([new Date().getMonth()]));
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const tasks = useLiveQuery(
    () => db.recurringTasks.where("resolutionId").equals(resolutionId).toArray()
  ) || [];

  const completions = useLiveQuery(
    () => db.recurringTaskCompletions.toArray()
  ) || [];

  const getTask = (monthIndex: number, weekIndex: number) => {
    return tasks.find(t => t.monthIndex === monthIndex && t.weekIndex === weekIndex);
  };

  const isTaskCompleted = (taskId: number) => {
    return completions.some(c => c.taskId === taskId && c.completed);
  };

  const filledSlots = tasks.length;
  const completedTasks = tasks.filter(t => t.id && isTaskCompleted(t.id)).length;
  const progress = (completedTasks / Math.max(filledSlots, 1)) * 100;

  const toggleMonth = (monthIndex: number) => {
    const newExpanded = new Set(expandedMonths);
    if (newExpanded.has(monthIndex)) {
      newExpanded.delete(monthIndex);
    } else {
      newExpanded.add(monthIndex);
    }
    setExpandedMonths(newExpanded);
  };

  const handleAddTask = async () => {
    if (!newTask.trim() || selectedMonth === null || selectedWeek === null) return;

    // Check if task exists for this slot
    const existing = getTask(selectedMonth, selectedWeek);
    if (existing?.id) {
      await db.recurringTasks.update(existing.id, {
        title: newTask.trim(),
      });
    } else {
      await db.recurringTasks.add({
        resolutionId,
        title: newTask.trim(),
        monthIndex: selectedMonth,
        weekIndex: selectedWeek,
        createdAt: new Date().toISOString(),
      });
    }

    setNewTask("");
    setSelectedMonth(null);
    setSelectedWeek(null);
    setShowModal(false);
  };

  const handleEditTask = async () => {
    if (!editingTask || !newTask.trim()) return;
    
    const existing = getTask(editingTask.monthIndex, editingTask.weekIndex);
    if (existing?.id) {
      await db.recurringTasks.update(existing.id, {
        title: newTask.trim(),
      });
    }
    
    setEditingTask(null);
    setNewTask("");
  };

  const toggleCompletion = async (taskId: number) => {
    const existing = completions.find(c => c.taskId === taskId);

    if (existing) {
      await db.recurringTaskCompletions.update(existing.id!, {
        completed: !existing.completed,
      });
    } else {
      await db.recurringTaskCompletions.add({
        taskId,
        date: new Date().toISOString().split("T")[0],
        completed: true,
      });
    }
  };

  const deleteTask = async (monthIndex: number, weekIndex: number) => {
    const task = getTask(monthIndex, weekIndex);
    if (task?.id) {
      // Delete completions first
      const taskCompletions = completions.filter(c => c.taskId === task.id);
      for (const c of taskCompletions) {
        if (c.id) await db.recurringTaskCompletions.delete(c.id);
      }
      await db.recurringTasks.delete(task.id);
    }
  };

  const openAddModal = (monthIndex: number, weekIndex: number) => {
    setSelectedMonth(monthIndex);
    setSelectedWeek(weekIndex);
    const existing = getTask(monthIndex, weekIndex);
    setNewTask(existing?.title || "");
    setShowModal(true);
  };

  const openEditModal = (monthIndex: number, weekIndex: number) => {
    const task = getTask(monthIndex, weekIndex);
    if (task) {
      setEditingTask({ monthIndex, weekIndex, title: task.title });
      setNewTask(task.title);
    }
  };

  return (
    <div className="space-y-6">
      {/* Animations */}
      <style jsx>{`
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scale-in {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes check-pop {
          0% { transform: scale(0); }
          50% { transform: scale(1.2); }
          100% { transform: scale(1); }
        }
        .animate-slide-up { animation: slide-up 0.5s ease-out forwards; }
        .animate-scale-in { animation: scale-in 0.4s ease-out forwards; }
        .animate-check { animation: check-pop 0.3s ease-out; }
      `}</style>

      {/* Progress Summary */}
      <div className={`bg-linear-to-br from-white via-pine/5 to-white rounded-2xl p-6 shadow-lg border border-pine/10 transition-all duration-500 ${
        mounted ? "animate-scale-in" : "opacity-0"
      }`}>
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 mb-1">
            <Calendar className="w-5 h-5 text-pine" />
            <p className="text-sm text-slate">Yearly Progress</p>
          </div>
          <p className="text-5xl font-bold text-charcoal">
            {completedTasks}<span className="text-2xl text-slate">/{filledSlots}</span>
          </p>
          <p className="text-sm text-slate mt-1">tasks completed</p>
        </div>

        {filledSlots > 0 && (
          <ProgressBar
            progress={progress}
            color={completedTasks >= filledSlots && filledSlots > 0 ? "gold" : "pine"}
            height="lg"
          />
        )}
      </div>

      {/* Monthly Task Grid */}
      <div className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-slate/10 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.1s" }}>
        <h3 className="font-semibold text-charcoal p-4 border-b border-ivory bg-linear-to-r from-ivory to-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-gold" />
          Weekly Tasks by Month
        </h3>

        <div className="divide-y divide-ivory">
          {MONTHS.map((month, monthIndex) => {
            const isExpanded = expandedMonths.has(monthIndex);
            const monthTasks = tasks.filter(t => t.monthIndex === monthIndex);
            const monthCompleted = monthTasks.filter(t => t.id && isTaskCompleted(t.id)).length;

            return (
              <div key={month}>
                <button
                  onClick={() => toggleMonth(monthIndex)}
                  className="w-full p-4 flex items-center justify-between hover:bg-ivory/50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    {isExpanded ? <ChevronDown className="w-4 h-4 text-slate" /> : <ChevronRight className="w-4 h-4 text-slate" />}
                    <span className="font-semibold text-charcoal">{month}</span>
                    <span className="text-xs text-slate bg-ivory px-2 py-0.5 rounded-full">
                      {monthCompleted}/{monthTasks.length} done
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 grid grid-cols-2 gap-2">
                    {[0, 1, 2, 3].map((weekIndex) => {
                      const task = getTask(monthIndex, weekIndex);
                      const isCompleted = task?.id ? isTaskCompleted(task.id) : false;

                      return (
                        <div
                          key={weekIndex}
                          className={`p-3 rounded-xl border transition-all ${
                            task
                              ? isCompleted
                                ? "bg-pine/10 border-pine/20"
                                : "bg-white border-slate/20 hover:border-pine/30"
                              : "bg-ivory/50 border-dashed border-slate/20 hover:border-pine/30"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-slate font-medium">Week {weekIndex + 1}</span>
                            {task && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => openEditModal(monthIndex, weekIndex)}
                                  className="p-1 hover:bg-ivory rounded transition-all"
                                >
                                  <Pencil className="w-3 h-3 text-slate" />
                                </button>
                                <button
                                  onClick={() => deleteTask(monthIndex, weekIndex)}
                                  className="p-1 hover:bg-cranberry/10 rounded transition-all"
                                >
                                  <Trash2 className="w-3 h-3 text-cranberry" />
                                </button>
                              </div>
                            )}
                          </div>

                          {task ? (
                            <button
                              onClick={() => task.id && toggleCompletion(task.id)}
                              className="w-full text-left flex items-center gap-2"
                            >
                              <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                                isCompleted ? "bg-pine text-white" : "border-2 border-slate-light"
                              }`}>
                                {isCompleted && <Check className="w-3 h-3" />}
                              </div>
                              <span className={`text-sm ${isCompleted ? "text-slate line-through" : "text-charcoal"}`}>
                                {task.title}
                              </span>
                            </button>
                          ) : (
                            <button
                              onClick={() => openAddModal(monthIndex, weekIndex)}
                              className="w-full text-center py-2 text-slate hover:text-pine transition-colors"
                            >
                              <Plus className="w-4 h-4 mx-auto mb-1" />
                              <span className="text-xs">Add Task</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {completedTasks >= filledSlots && filledSlots > 0 && (
        <div className={`bg-linear-to-r from-gold/20 to-gold/10 rounded-2xl p-4 text-center border border-gold/30 shadow-lg transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.2s" }}>
          <p className="text-2xl mb-1">🎉</p>
          <p className="text-charcoal font-medium">All tasks completed!</p>
        </div>
      )}

      {/* Add Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setNewTask(""); }} title={`Add Task - ${selectedMonth !== null ? MONTHS[selectedMonth] : ""} Week ${selectedWeek !== null ? selectedWeek + 1 : ""}`}>
        <div className="space-y-4">
          <Input
            label="Task"
            placeholder="e.g., Learn 5 new words"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddTask()}
          />
          <Button onClick={handleAddTask} className="w-full hover:scale-[1.02] transition-transform">
            Add Task
          </Button>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editingTask} onClose={() => { setEditingTask(null); setNewTask(""); }} title="Edit Task">
        <div className="space-y-4">
          <Input
            label="Task"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleEditTask()}
          />
          <Button onClick={handleEditTask} className="w-full hover:scale-[1.02] transition-transform">
            Save Changes
          </Button>
        </div>
      </Modal>
    </div>
  );
}

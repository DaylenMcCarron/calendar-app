"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { Subtask } from "@/lib/types";
import { ProgressBar, Button, Input, Modal } from "@/components/ui";
import { useState, useSyncExternalStore } from "react";
import { Plus, Check, Trash2, GripVertical, Rocket } from "lucide-react";

const emptySubscribe = () => () => {};

interface SubtaskManagerProps {
  resolutionId: string;
}

export function SubtaskManager({ resolutionId }: SubtaskManagerProps) {
  const [showModal, setShowModal] = useState(false);
  const [newTask, setNewTask] = useState("");
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const subtasks = useLiveQuery(
    () => db.subtasks.where("resolutionId").equals(resolutionId).sortBy("order")
  ) || [];

  const completedCount = subtasks.filter((t) => t.completed).length;
  const totalCount = subtasks.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  const handleAdd = async () => {
    if (!newTask.trim()) return;

    await db.subtasks.add({
      resolutionId,
      title: newTask.trim(),
      completed: false,
      order: subtasks.length,
      createdAt: new Date().toISOString(),
    });

    setNewTask("");
    setShowModal(false);
  };

  const toggleTask = async (task: Subtask) => {
    if (!task.id) return;
    await db.subtasks.update(task.id, { completed: !task.completed });
  };

  const deleteTask = async (id: number) => {
    await db.subtasks.delete(id);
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
        @keyframes rocket-shake {
          0%, 100% { transform: translateY(0) rotate(-5deg); }
          50% { transform: translateY(-5px) rotate(5deg); }
        }
        .animate-slide-up { animation: slide-up 0.5s ease-out forwards; }
        .animate-scale-in { animation: scale-in 0.4s ease-out forwards; }
        .animate-check { animation: check-pop 0.3s ease-out; }
        .animate-rocket { animation: rocket-shake 1s ease-in-out infinite; }
      `}</style>

      {/* Progress Summary */}
      <div className={`bg-linear-to-br from-white via-pine/5 to-white rounded-2xl p-6 shadow-lg border border-pine/10 transition-all duration-500 ${
        mounted ? "animate-scale-in" : "opacity-0"
      }`}>
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 mb-2">
            <Rocket className="w-6 h-6 text-pine animate-rocket" />
          </div>
          <p className="text-5xl font-bold text-charcoal">{completedCount}<span className="text-2xl text-slate">/{totalCount}</span></p>
          <p className="text-sm text-slate mt-1">Tasks Completed</p>
        </div>
        <ProgressBar
          progress={progress}
          color={progress >= 100 ? "gold" : "pine"}
          height="lg"
          showLabel
        />
        
        <Button onClick={() => setShowModal(true)} className="w-full mt-4 hover:scale-[1.02] transition-transform">
          <Plus className="w-4 h-4 mr-2" />
          Add Task
        </Button>
      </div>

      {/* Task List */}
      <div className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-slate/10 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.1s" }}>
        <h3 className="font-semibold text-charcoal p-4 border-b border-ivory bg-linear-to-r from-ivory to-white">Project Tasks</h3>
        
        {subtasks.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-slate font-medium">No tasks yet</p>
            <p className="text-sm text-slate-light mt-1">Add tasks to track your project progress</p>
          </div>
        ) : (
          <div className="divide-y divide-ivory">
            {subtasks.map((task) => (
              <div
                key={task.id}
                className={`p-4 flex items-center gap-3 transition-all duration-200 ${
                  task.completed ? "bg-pine/5" : "hover:bg-ivory/50"
                }`}
              >
                <GripVertical className="w-4 h-4 text-slate-light cursor-grab hover:text-slate transition-colors" />
                
                <button
                  onClick={() => toggleTask(task)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                    task.completed ? "bg-pine text-white scale-100" : "border-2 border-slate-light hover:border-pine hover:scale-110"
                  }`}
                >
                  {task.completed && <Check className="w-4 h-4 animate-check" />}
                </button>
                
                <span className={`flex-1 transition-all duration-200 ${task.completed ? "text-slate line-through" : "text-charcoal"}`}>
                  {task.title}
                </span>
                
                <button
                  onClick={() => task.id && deleteTask(task.id)}
                  className="p-2 hover:bg-cranberry/10 rounded-lg transition-all hover:scale-110"
                >
                  <Trash2 className="w-4 h-4 text-cranberry" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {progress >= 100 && totalCount > 0 && (
        <div className={`bg-linear-to-r from-gold/20 to-gold/10 rounded-2xl p-4 text-center border border-gold/30 shadow-lg transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.2s" }}>
          <p className="text-2xl mb-1">🚀</p>
          <p className="text-charcoal font-medium">Project Ready for Launch!</p>
        </div>
      )}

      {/* Add Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Task">
        <div className="space-y-4">
          <Input
            label="Task Title"
            placeholder="What needs to be done?"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <Button onClick={handleAdd} className="w-full hover:scale-[1.02] transition-transform">
            Add Task
          </Button>
        </div>
      </Modal>
    </div>
  );
}

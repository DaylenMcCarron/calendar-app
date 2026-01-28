"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { ChecklistConfig } from "@/lib/types";
import { ProgressBar, Button, Input, Modal } from "@/components/ui";
import { Check, Circle, Sparkles, Plus, Pencil, Trash2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

interface ChecklistTrackerProps {
  resolutionId: string;
  config: ChecklistConfig;
}

export function ChecklistTracker({ resolutionId, config }: ChecklistTrackerProps) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [newItemTitle, setNewItemTitle] = useState("");

  const checklistItems = useLiveQuery(
    () => db.checklistItems.where("resolutionId").equals(resolutionId).toArray()
  ) || [];

  // Combine config items with custom items
  const customItems = checklistItems.filter(i => i.isCustom);
  const allItems = [...config.items, ...customItems.map(i => i.title || i.itemKey)];
  
  const completedCount = allItems.filter((item) => {
    const key = typeof item === 'string' ? item : item;
    return checklistItems.some((i) => i.itemKey === key && i.completed);
  }).length;
  const progress = (completedCount / allItems.length) * 100;

  const isCompleted = (itemKey: string) => {
    return checklistItems.some((i) => i.itemKey === itemKey && i.completed);
  };

  const toggleItem = async (itemKey: string) => {
    const existing = checklistItems.find((i) => i.itemKey === itemKey);
    
    if (existing) {
      await db.checklistItems.update(existing.id!, {
        completed: !existing.completed,
        completedAt: !existing.completed ? new Date().toISOString() : undefined,
      });
    } else {
      await db.checklistItems.add({
        resolutionId,
        itemKey,
        completed: true,
        completedAt: new Date().toISOString(),
      });
    }
  };

  const handleAddItem = async () => {
    if (!newItemTitle.trim()) return;
    
    await db.checklistItems.add({
      resolutionId,
      itemKey: newItemTitle.trim(),
      title: newItemTitle.trim(),
      completed: false,
      isCustom: true,
    });
    
    setNewItemTitle("");
    setShowAddModal(false);
  };

  const handleEditItem = async (oldKey: string, newTitle: string) => {
    const existing = checklistItems.find((i) => i.itemKey === oldKey);
    if (existing?.id) {
      await db.checklistItems.update(existing.id, {
        itemKey: newTitle,
        title: newTitle,
      });
    }
    setEditingItem(null);
    setNewItemTitle("");
  };

  const handleDeleteItem = async (itemKey: string) => {
    const existing = checklistItems.find((i) => i.itemKey === itemKey);
    if (existing?.id) {
      await db.checklistItems.delete(existing.id);
    }
  };

  const openEdit = (itemKey: string) => {
    setEditingItem(itemKey);
    setNewItemTitle(itemKey);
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
      <div className={`bg-white rounded-2xl p-6 shadow-lg border border-slate/10 transition-all duration-500 ${
        mounted ? "animate-scale-in" : "opacity-0"
      }`}>
        <div className="text-center mb-4">
          <p className="text-5xl font-bold text-charcoal">{completedCount}<span className="text-2xl text-slate">/{config.items.length}</span></p>
          <p className="text-sm text-slate mt-1">Skills Completed</p>
        </div>
        <ProgressBar
          progress={progress}
          color={progress >= 100 ? "gold" : "pine"}
          height="lg"
          showLabel
        />
      </div>

      {/* Checklist */}
      <div className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-slate/10 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.1s" }}>
        <h3 className="font-semibold text-charcoal p-4 border-b border-ivory bg-linear-to-r from-ivory to-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-gold" />
          Skills to Learn
        </h3>
        <div className="divide-y divide-ivory">
          {config.items.map((item, idx) => {
            const completed = isCompleted(item);
            return (
              <div key={idx} className="flex items-center gap-2 pr-2">
                <button
                  onClick={() => toggleItem(item)}
                  className="flex-1 p-4 flex items-center gap-3 hover:bg-pine/5 transition-all duration-200 text-left group"
                >
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                    completed ? "bg-pine text-white scale-100" : "border-2 border-slate-light group-hover:border-pine group-hover:scale-110"
                  }`}>
                    {completed ? <Check className="w-4 h-4 animate-check" /> : <Circle className="w-4 h-4 text-transparent" />}
                  </div>
                  <span className={`flex-1 transition-all duration-200 ${completed ? "text-slate line-through" : "text-charcoal"}`}>
                    {item}
                  </span>
                  {completed && <span className="text-pine text-xs font-medium">✓ Done</span>}
                </button>
                <button
                  onClick={() => openEdit(item)}
                  className="p-2 hover:bg-ivory rounded-lg transition-all hover:scale-110"
                >
                  <Pencil className="w-4 h-4 text-slate" />
                </button>
              </div>
            );
          })}
          {/* Custom Items */}
          {customItems.map((item, idx) => {
            const completed = isCompleted(item.itemKey);
            return (
              <div key={`custom-${idx}`} className="flex items-center gap-2 pr-2 bg-pine/5">
                <button
                  onClick={() => toggleItem(item.itemKey)}
                  className="flex-1 p-4 flex items-center gap-3 hover:bg-pine/10 transition-all duration-200 text-left group"
                >
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                    completed ? "bg-pine text-white scale-100" : "border-2 border-slate-light group-hover:border-pine group-hover:scale-110"
                  }`}>
                    {completed ? <Check className="w-4 h-4 animate-check" /> : <Circle className="w-4 h-4 text-transparent" />}
                  </div>
                  <span className={`flex-1 transition-all duration-200 ${completed ? "text-slate line-through" : "text-charcoal"}`}>
                    {item.title || item.itemKey}
                  </span>
                  {completed && <span className="text-pine text-xs font-medium">✓ Done</span>}
                </button>
                <button
                  onClick={() => openEdit(item.itemKey)}
                  className="p-2 hover:bg-ivory rounded-lg transition-all hover:scale-110"
                >
                  <Pencil className="w-4 h-4 text-slate" />
                </button>
                <button
                  onClick={() => handleDeleteItem(item.itemKey)}
                  className="p-2 hover:bg-cranberry/10 rounded-lg transition-all hover:scale-110"
                >
                  <Trash2 className="w-4 h-4 text-cranberry" />
                </button>
              </div>
            );
          })}
        </div>
        <div className="p-4 border-t border-ivory">
          <Button onClick={() => setShowAddModal(true)} variant="secondary" className="w-full">
            <Plus className="w-4 h-4 mr-2" />
            Add New Skill
          </Button>
        </div>
      </div>

      {progress >= 100 && (
        <div className={`bg-linear-to-r from-gold/20 to-gold/10 rounded-2xl p-4 text-center border border-gold/30 shadow-lg transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.2s" }}>
          <p className="text-2xl mb-1">🎸</p>
          <p className="text-charcoal font-medium">You&apos;ve mastered music theory!</p>
        </div>
      )}

      {/* Add Modal */}
      <Modal isOpen={showAddModal} onClose={() => { setShowAddModal(false); setNewItemTitle(""); }} title="Add New Skill">
        <div className="space-y-4">
          <Input
            label="Skill Name"
            placeholder="e.g., Jazz Chords"
            value={newItemTitle}
            onChange={(e) => setNewItemTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddItem()}
          />
          <Button onClick={handleAddItem} className="w-full hover:scale-[1.02] transition-transform">
            <Plus className="w-4 h-4 mr-2" />
            Add Skill
          </Button>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editingItem} onClose={() => { setEditingItem(null); setNewItemTitle(""); }} title="Edit Skill">
        <div className="space-y-4">
          <Input
            label="Skill Name"
            value={newItemTitle}
            onChange={(e) => setNewItemTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && editingItem && handleEditItem(editingItem, newItemTitle)}
          />
          <Button onClick={() => editingItem && handleEditItem(editingItem, newItemTitle)} className="w-full hover:scale-[1.02] transition-transform">
            Save Changes
          </Button>
        </div>
      </Modal>
    </div>
  );
}

"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { InvestmentTrackerConfig, Investment } from "@/lib/types";
import { ProgressBar, Button, Input, Modal } from "@/components/ui";
import { useState, useSyncExternalStore } from "react";
import { Plus, TrendingUp, TrendingDown, Pencil, Trash2, ChevronDown, ChevronRight, PiggyBank, Wallet, FolderOpen } from "lucide-react";

const emptySubscribe = () => () => {};

interface InvestmentTrackerProps {
  resolutionId: string;
  config: InvestmentTrackerConfig;
}

export function InvestmentTracker({ resolutionId, config }: InvestmentTrackerProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null);
  const [quickEditInvestment, setQuickEditInvestment] = useState<Investment | null>(null);
  const [deletingInvestment, setDeletingInvestment] = useState<Investment | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [expandedSubCategories, setExpandedSubCategories] = useState<Set<string>>(new Set());
  const [form, setForm] = useState({ category: "", subCategory: "", name: "", originalValue: "", currentValue: "" });
  const [quickValue, setQuickValue] = useState("");
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [formErrors, setFormErrors] = useState<Record<string, boolean>>({});
  const [addToCategory, setAddToCategory] = useState<{ category: string; subCategory?: string } | null>(null);

  const investments = useLiveQuery(
    () => db.investments.where("resolutionId").equals(resolutionId).toArray()
  ) || [];

  // Group by category and subcategory
  const categories = investments.reduce((acc, inv) => {
    const cat = inv.category;
    const subCat = inv.subCategory || "Other";
    if (!acc[cat]) acc[cat] = {};
    if (!acc[cat][subCat]) acc[cat][subCat] = [];
    acc[cat][subCat].push(inv);
    return acc;
  }, {} as Record<string, Record<string, Investment[]>>);

  // Get unique categories and subcategories for suggestions
  const uniqueCategories = [...new Set(investments.map(i => i.category))];
  const uniqueSubCategories = [...new Set(investments.map(i => i.subCategory).filter(Boolean))];

  const totalOriginal = investments.reduce((sum, i) => sum + i.originalValue, 0);
  const totalCurrent = investments.reduce((sum, i) => sum + i.currentValue, 0);
  const totalGain = totalCurrent - totalOriginal;
  const gainPercent = totalOriginal > 0 ? ((totalGain / totalOriginal) * 100) : 0;
  const progress = (totalCurrent / config.targetAmount) * 100;

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(category)) {
      newExpanded.delete(category);
    } else {
      newExpanded.add(category);
    }
    setExpandedCategories(newExpanded);
  };

  const toggleSubCategory = (key: string) => {
    const newExpanded = new Set(expandedSubCategories);
    if (newExpanded.has(key)) {
      newExpanded.delete(key);
    } else {
      newExpanded.add(key);
    }
    setExpandedSubCategories(newExpanded);
  };

  const resetForm = () => {
    setForm({ category: "", subCategory: "", name: "", originalValue: "", currentValue: "" });
    setFormErrors({});
  };

  const validateForm = () => {
    const errors: Record<string, boolean> = {};
    if (!form.category.trim()) errors.category = true;
    if (!form.name.trim()) errors.name = true;
    if (!form.originalValue || parseFloat(form.originalValue) <= 0) errors.originalValue = true;
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAdd = async () => {
    if (!validateForm()) return;
    
    const category = form.category.trim();
    
    await db.investments.add({
      resolutionId,
      category,
      subCategory: form.subCategory.trim() || undefined,
      name: form.name.trim(),
      originalValue: parseFloat(form.originalValue),
      currentValue: parseFloat(form.currentValue) || parseFloat(form.originalValue),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    
    // Auto-expand the category where investment was added
    setExpandedCategories(prev => new Set([...prev, category]));
    
    resetForm();
    setShowAddModal(false);
  };

  const handleUpdate = async () => {
    if (!editingInvestment?.id) return;
    
    await db.investments.update(editingInvestment.id, {
      category: form.category.trim() || editingInvestment.category,
      subCategory: form.subCategory.trim() || editingInvestment.subCategory,
      name: form.name.trim() || editingInvestment.name,
      originalValue: parseFloat(form.originalValue) || editingInvestment.originalValue,
      currentValue: parseFloat(form.currentValue) || editingInvestment.currentValue,
      updatedAt: new Date().toISOString(),
    });
    
    setEditingInvestment(null);
    resetForm();
  };

  const handleQuickUpdate = async () => {
    if (!quickEditInvestment?.id || !quickValue) return;
    
    await db.investments.update(quickEditInvestment.id, {
      currentValue: parseFloat(quickValue),
      updatedAt: new Date().toISOString(),
    });
    
    setQuickEditInvestment(null);
    setQuickValue("");
  };

  const handleDelete = async () => {
    if (!deletingInvestment?.id) return;
    await db.investments.delete(deletingInvestment.id);
    setDeletingInvestment(null);
  };

  const openQuickEdit = (investment: Investment) => {
    setQuickEditInvestment(investment);
    setQuickValue(investment.currentValue.toString());
  };

  const openEdit = (investment: Investment) => {
    setEditingInvestment(investment);
    setForm({
      category: investment.category,
      subCategory: investment.subCategory || "",
      name: investment.name,
      originalValue: investment.originalValue.toString(),
      currentValue: investment.currentValue.toString(),
    });
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setAddToCategory(null);
    resetForm();
  };

  const openAddToCategory = (category: string, subCategory?: string) => {
    setAddToCategory({ category, subCategory });
    setForm({ 
      category, 
      subCategory: subCategory || "", 
      name: "", 
      originalValue: "", 
      currentValue: "" 
    });
    setShowAddModal(true);
  };

  const closeEditModal = () => {
    setEditingInvestment(null);
    resetForm();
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
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 20px rgba(46, 125, 50, 0.2); }
          50% { box-shadow: 0 0 40px rgba(46, 125, 50, 0.4); }
        }
        @keyframes coin-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        .animate-slide-up { animation: slide-up 0.5s ease-out forwards; }
        .animate-scale-in { animation: scale-in 0.4s ease-out forwards; }
        .animate-pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
        .animate-coin { animation: coin-bounce 2s ease-in-out infinite; }
      `}</style>

      {/* Summary Card */}
      <div className={`bg-linear-to-br from-white via-pine/5 to-white rounded-2xl p-6 shadow-lg border border-pine/10 transition-all duration-500 ${
        mounted ? "animate-scale-in" : "opacity-0"
      } ${progress >= 100 ? "animate-pulse-glow" : ""}`}>
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 mb-2">
            <PiggyBank className="w-6 h-6 text-pine animate-coin" />
          </div>
          <p className="text-sm text-slate">Total Portfolio Value</p>
          <p className="text-4xl font-bold text-charcoal">₹{totalCurrent.toLocaleString()}</p>
          <p className="text-xs text-slate mt-1">Invested: ₹{totalOriginal.toLocaleString()}</p>
          <div className={`inline-flex items-center gap-1 mt-2 px-3 py-1 rounded-full ${totalGain >= 0 ? "bg-pine/10 text-pine" : "bg-cranberry/10 text-cranberry"}`}>
            {totalGain >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            <span className="text-sm font-medium">
              {totalGain >= 0 ? "+" : ""}₹{totalGain.toLocaleString()} ({gainPercent.toFixed(1)}%)
            </span>
          </div>
        </div>

        <ProgressBar
          progress={progress}
          color={progress >= 100 ? "gold" : "pine"}
          height="lg"
          showLabel
          label={`₹${totalCurrent.toLocaleString()} / ₹${config.targetAmount.toLocaleString()}`}
        />

        <Button onClick={() => setShowAddModal(true)} className="w-full mt-4 hover:scale-[1.02] transition-transform">
          <Plus className="w-4 h-4 mr-2" />
          Add Investment
        </Button>
      </div>

      {/* Categories */}
      {Object.entries(categories).map(([category, subCategories], catIdx) => {
        const catItems = Object.values(subCategories).flat();
        const catTotal = catItems.reduce((sum, i) => sum + i.currentValue, 0);
        const catOriginal = catItems.reduce((sum, i) => sum + i.originalValue, 0);
        const catGain = catTotal - catOriginal;
        const isExpanded = expandedCategories.has(category);

        return (
          <div 
            key={category} 
            className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-slate/10 transition-all duration-500 ${
              mounted ? "animate-slide-up" : "opacity-0"
            }`}
            style={{ animationDelay: `${0.1 + catIdx * 0.1}s` }}
          >
            <button
              onClick={() => toggleCategory(category)}
              className="w-full p-4 flex items-center justify-between hover:bg-ivory/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                {isExpanded ? <ChevronDown className="w-4 h-4 text-slate" /> : <ChevronRight className="w-4 h-4 text-slate" />}
                <Wallet className="w-4 h-4 text-pine" />
                <span className="font-semibold text-charcoal">{category}</span>
                <span className="text-xs text-slate bg-ivory px-2 py-0.5 rounded-full">({catItems.length})</span>
              </div>
              <div className="text-right">
                <p className="font-medium text-charcoal">₹{catTotal.toLocaleString()}</p>
                <p className={`text-xs ${catGain >= 0 ? "text-pine" : "text-cranberry"}`}>
                  {catGain >= 0 ? "+" : ""}₹{catGain.toLocaleString()}
                </p>
              </div>
            </button>

            {isExpanded && (
              <div className="border-t border-ivory">
                {/* Add to Category Button */}
                <button
                  onClick={() => openAddToCategory(category)}
                  className="w-full p-3 flex items-center justify-center gap-2 text-pine hover:bg-pine/10 transition-colors border-b border-ivory"
                >
                  <Plus className="w-4 h-4" />
                  <span className="text-sm font-medium">Add to {category}</span>
                </button>

                {Object.entries(subCategories).map(([subCategory, items]) => {
                  const subKey = `${category}-${subCategory}`;
                  const isSubExpanded = expandedSubCategories.has(subKey);
                  const subTotal = items.reduce((sum, i) => sum + i.currentValue, 0);
                  const subGain = subTotal - items.reduce((sum, i) => sum + i.originalValue, 0);
                  const hasOnlyOther = Object.keys(subCategories).length === 1 && subCategory === "Other";

                  if (hasOnlyOther) {
                    return items.map((item) => {
                      const itemGain = item.currentValue - item.originalValue;
                      const itemGainPercent = item.originalValue > 0 ? ((itemGain / item.originalValue) * 100) : 0;
                      return (
                        <div key={item.id} className="p-4 border-b border-ivory last:border-0 flex items-center justify-between hover:bg-ivory/30 transition-colors">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-charcoal truncate">{item.name}</p>
                            <p className="text-xs text-slate">Invested: ₹{item.originalValue.toLocaleString()}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button 
                              onClick={() => openQuickEdit(item)} 
                              className="text-right px-2 py-1 rounded-lg hover:bg-pine/10 transition-colors"
                            >
                              <p className="font-medium text-charcoal">₹{item.currentValue.toLocaleString()}</p>
                              <p className={`text-xs ${itemGain >= 0 ? "text-pine" : "text-cranberry"}`}>
                                {itemGain >= 0 ? "+" : ""}{itemGainPercent.toFixed(1)}%
                              </p>
                            </button>
                            <button onClick={() => openEdit(item)} className="p-2 hover:bg-ivory rounded-lg transition-all hover:scale-110" title="Edit all details">
                              <Pencil className="w-4 h-4 text-slate" />
                            </button>
                            <button onClick={() => setDeletingInvestment(item)} className="p-2 hover:bg-cranberry/10 rounded-lg transition-all hover:scale-110" title="Delete">
                              <Trash2 className="w-4 h-4 text-cranberry" />
                            </button>
                          </div>
                        </div>
                      );
                    });
                  }

                  return (
                    <div key={subCategory} className="border-b border-ivory last:border-0">
                      <button
                        onClick={() => toggleSubCategory(subKey)}
                        className="w-full px-6 py-3 flex items-center justify-between hover:bg-ivory/30 transition-colors bg-ivory/20"
                      >
                        <div className="flex items-center gap-2">
                          {isSubExpanded ? <ChevronDown className="w-3 h-3 text-slate" /> : <ChevronRight className="w-3 h-3 text-slate" />}
                          <FolderOpen className="w-3 h-3 text-sage" />
                          <span className="text-sm font-medium text-charcoal">{subCategory}</span>
                          <span className="text-xs text-slate">({items.length})</span>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-charcoal">₹{subTotal.toLocaleString()}</p>
                          <p className={`text-xs ${subGain >= 0 ? "text-pine" : "text-cranberry"}`}>
                            {subGain >= 0 ? "+" : ""}₹{subGain.toLocaleString()}
                          </p>
                        </div>
                      </button>
                      {isSubExpanded && items.map((item) => {
                        const itemGain = item.currentValue - item.originalValue;
                        const itemGainPercent = item.originalValue > 0 ? ((itemGain / item.originalValue) * 100) : 0;
                        return (
                          <div key={item.id} className="px-8 py-3 border-t border-ivory/50 flex items-center justify-between hover:bg-ivory/20 transition-colors">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-charcoal text-sm truncate">{item.name}</p>
                              <p className="text-xs text-slate">Invested: ₹{item.originalValue.toLocaleString()}</p>
                            </div>
                            <div className="flex items-center gap-1">
                              <button 
                                onClick={() => openQuickEdit(item)} 
                                className="text-right px-2 py-1 rounded-lg hover:bg-pine/10 transition-colors"
                              >
                                <p className="font-medium text-charcoal text-sm">₹{item.currentValue.toLocaleString()}</p>
                                <p className={`text-xs ${itemGain >= 0 ? "text-pine" : "text-cranberry"}`}>
                                  {itemGain >= 0 ? "+" : ""}{itemGainPercent.toFixed(1)}%
                                </p>
                              </button>
                              <button onClick={() => openEdit(item)} className="p-1.5 hover:bg-ivory rounded-lg transition-all hover:scale-110" title="Edit all details">
                                <Pencil className="w-3.5 h-3.5 text-slate" />
                              </button>
                              <button onClick={() => setDeletingInvestment(item)} className="p-1.5 hover:bg-cranberry/10 rounded-lg transition-all hover:scale-110" title="Delete">
                                <Trash2 className="w-3.5 h-3.5 text-cranberry" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {investments.length === 0 && (
        <div className={`bg-white rounded-2xl p-8 shadow-lg text-center border border-slate/10 transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.1s" }}>
          <PiggyBank className="w-12 h-12 text-slate-light mx-auto mb-3" />
          <p className="text-slate font-medium">No investments added yet</p>
          <p className="text-sm text-slate-light mt-1">Start tracking your savings!</p>
        </div>
      )}

      {/* Add Modal */}
      <Modal isOpen={showAddModal} onClose={closeAddModal} title={addToCategory ? `Add to ${addToCategory.category}${addToCategory.subCategory ? ` › ${addToCategory.subCategory}` : ""}` : "Add Investment"}>
        <div className="space-y-4">
          {!addToCategory && (
            <div>
              <Input
                label="Category *"
                placeholder="e.g., Stocks, Mutual Funds, FD"
                value={form.category}
                onChange={(e) => {
                  setForm({ ...form, category: e.target.value });
                  setFormErrors({ ...formErrors, category: false });
                }}
                list="add-categories"
                className={formErrors.category ? "border-cranberry" : ""}
              />
              {formErrors.category && <p className="text-xs text-cranberry mt-1">Category is required</p>}
            </div>
          )}
          {!addToCategory && (
            <datalist id="add-categories">
              {uniqueCategories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          )}

          {addToCategory && (
            <div className="bg-ivory rounded-xl p-3 text-sm">
              <p className="text-slate">Adding to:</p>
              <p className="font-semibold text-charcoal">{addToCategory.category}{addToCategory.subCategory ? ` › ${addToCategory.subCategory}` : ""}</p>
            </div>
          )}

          {!addToCategory?.subCategory && (
            <Input
              label="Sub-Category (Optional)"
              placeholder="e.g., Large Cap, Mid Cap, Tax Saver"
              value={form.subCategory}
              onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
              list="add-subcategories"
            />
          )}
          <datalist id="add-subcategories">
            {uniqueSubCategories.map((subCat) => (
              <option key={subCat} value={subCat} />
            ))}
          </datalist>
          
          <div>
            <Input
              label="Name *"
              placeholder="e.g., Reliance, SBI Blue Chip"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                setFormErrors({ ...formErrors, name: false });
              }}
              className={formErrors.name ? "border-cranberry" : ""}
            />
            {formErrors.name && <p className="text-xs text-cranberry mt-1">Name is required</p>}
          </div>
          
          <div>
            <Input
              label="Amount Invested (₹) *"
              type="number"
              placeholder="Amount invested"
              value={form.originalValue}
              onChange={(e) => {
                setForm({ ...form, originalValue: e.target.value, currentValue: form.currentValue || e.target.value });
                setFormErrors({ ...formErrors, originalValue: false });
              }}
              className={formErrors.originalValue ? "border-cranberry" : ""}
            />
            {formErrors.originalValue && <p className="text-xs text-cranberry mt-1">Valid amount is required</p>}
          </div>
          
          <Input
            label="Current Value (₹)"
            type="number"
            placeholder={form.originalValue ? `Default: ₹${parseFloat(form.originalValue).toLocaleString()}` : "Same as invested if empty"}
            value={form.currentValue}
            onChange={(e) => setForm({ ...form, currentValue: e.target.value })}
          />
          <p className="text-xs text-slate -mt-2">Leave empty if same as invested amount</p>
          
          <Button onClick={handleAdd} className="w-full hover:scale-[1.02] transition-transform">
            <Plus className="w-4 h-4 mr-2" />
            Add Investment
          </Button>
        </div>
      </Modal>

      {/* Edit Modal - Full Edit Capability */}
      <Modal isOpen={!!editingInvestment} onClose={closeEditModal} title="Edit Investment">
        <div className="space-y-4">
          {editingInvestment && (
            <div className={`p-3 rounded-xl text-sm ${
              editingInvestment.currentValue >= editingInvestment.originalValue 
                ? "bg-pine/10 text-pine" 
                : "bg-cranberry/10 text-cranberry"
            }`}>
              Current {editingInvestment.currentValue >= editingInvestment.originalValue ? "Gain" : "Loss"}: ₹
              {Math.abs(editingInvestment.currentValue - editingInvestment.originalValue).toLocaleString()} (
              {((editingInvestment.currentValue - editingInvestment.originalValue) / editingInvestment.originalValue * 100).toFixed(1)}%)
            </div>
          )}
          
          <Input
            label="Category"
            placeholder="e.g., Stocks, Mutual Funds"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            list="edit-categories"
          />
          <datalist id="edit-categories">
            {uniqueCategories.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>

          <Input
            label="Sub-Category (Optional)"
            placeholder="e.g., Large Cap, Mid Cap"
            value={form.subCategory}
            onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
            list="edit-subcategories"
          />
          <datalist id="edit-subcategories">
            {uniqueSubCategories.map((subCat) => (
              <option key={subCat} value={subCat} />
            ))}
          </datalist>

          <Input
            label="Name"
            placeholder="Investment name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          
          <Input
            label="Original Value (₹)"
            type="number"
            placeholder="Amount invested"
            value={form.originalValue}
            onChange={(e) => setForm({ ...form, originalValue: e.target.value })}
          />
          
          <Input
            label="Current Value (₹)"
            type="number"
            value={form.currentValue}
            onChange={(e) => setForm({ ...form, currentValue: e.target.value })}
          />
          
          <Button onClick={handleUpdate} className="w-full hover:scale-[1.02] transition-transform">
            <TrendingUp className="w-4 h-4 mr-2" />
            Save Changes
          </Button>
        </div>
      </Modal>

      {/* Quick Edit Modal - Just Update Current Value */}
      <Modal 
        isOpen={!!quickEditInvestment} 
        onClose={() => { setQuickEditInvestment(null); setQuickValue(""); }} 
        title="Update Value"
      >
        {quickEditInvestment && (
          <div className="space-y-4">
            <div className="bg-ivory rounded-xl p-4">
              <p className="font-semibold text-charcoal">{quickEditInvestment.name}</p>
              <p className="text-sm text-slate">{quickEditInvestment.category}{quickEditInvestment.subCategory ? ` › ${quickEditInvestment.subCategory}` : ""}</p>
              <div className="mt-2 pt-2 border-t border-slate/10">
                <p className="text-xs text-slate">Invested: ₹{quickEditInvestment.originalValue.toLocaleString()}</p>
                <p className="text-xs text-slate">Current: ₹{quickEditInvestment.currentValue.toLocaleString()}</p>
              </div>
            </div>
            
            <Input
              label="New Current Value (₹)"
              type="number"
              placeholder={`Current: ₹${quickEditInvestment.currentValue.toLocaleString()}`}
              value={quickValue}
              onChange={(e) => setQuickValue(e.target.value)}
              autoFocus
            />
            
            {quickValue && !isNaN(parseFloat(quickValue)) && (
              <div className={`p-3 rounded-xl text-sm ${
                parseFloat(quickValue) >= quickEditInvestment.originalValue 
                  ? "bg-pine/10 text-pine" 
                  : "bg-cranberry/10 text-cranberry"
              }`}>
                {parseFloat(quickValue) >= quickEditInvestment.originalValue ? "Gain" : "Loss"}: ₹
                {Math.abs(parseFloat(quickValue) - quickEditInvestment.originalValue).toLocaleString()} (
                {((parseFloat(quickValue) - quickEditInvestment.originalValue) / quickEditInvestment.originalValue * 100).toFixed(1)}%)
              </div>
            )}
            
            <Button 
              onClick={handleQuickUpdate} 
              className="w-full hover:scale-[1.02] transition-transform"
              disabled={!quickValue || isNaN(parseFloat(quickValue))}
            >
              <TrendingUp className="w-4 h-4 mr-2" />
              Update Value
            </Button>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal 
        isOpen={!!deletingInvestment} 
        onClose={() => setDeletingInvestment(null)} 
        title="Delete Investment"
      >
        {deletingInvestment && (
          <div className="space-y-4">
            <div className="bg-cranberry/10 rounded-xl p-4 text-center">
              <Trash2 className="w-10 h-10 text-cranberry mx-auto mb-2" />
              <p className="text-charcoal font-medium">Are you sure you want to delete</p>
              <p className="text-lg font-bold text-charcoal mt-1">&ldquo;{deletingInvestment.name}&rdquo;?</p>
              <p className="text-sm text-slate mt-2">
                {deletingInvestment.category}{deletingInvestment.subCategory ? ` › ${deletingInvestment.subCategory}` : ""}
              </p>
              <p className="text-sm text-slate">
                Value: ₹{deletingInvestment.currentValue.toLocaleString()}
              </p>
            </div>
            
            <p className="text-sm text-slate text-center">This action cannot be undone.</p>
            
            <div className="flex gap-2">
              <Button 
                variant="secondary" 
                onClick={() => setDeletingInvestment(null)} 
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={() => handleDelete()} 
                className="flex-1 bg-cranberry! hover:bg-cranberry/90!"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

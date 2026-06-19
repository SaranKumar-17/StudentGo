import { CostBreakdown, BudgetType } from '../types';
import { Hotel, Utensils, Compass, Bus, AlertTriangle, Sparkles, CheckCircle2 } from 'lucide-react';

interface BudgetBreakdownProps {
  costBreakdown: CostBreakdown[];
  estimatedTotalCost: number;
  budgetType: BudgetType;
  customBudget?: number;
  currency: string;
}

export default function BudgetBreakdown({
  costBreakdown,
  estimatedTotalCost,
  budgetType,
  customBudget,
  currency = 'USD'
}: BudgetBreakdownProps) {
  
  // Calculate budget limit reference
  const getBudgetLimit = (): { label: string; amount: number } => {
    if (budgetType === 'low') return { label: 'Typical Low Budget Target', amount: 50 * 5 }; // default $50/day estimate
    if (budgetType === 'medium') return { label: 'Medium Budget Target', amount: 100 * 5 }; // default $100/day estimate
    return { label: 'Your Custom Limit', amount: customBudget || 500 };
  };

  const limit = getBudgetLimit();
  const isOverBudget = estimatedTotalCost > limit.amount;
  const ratio = Math.min(100, (estimatedTotalCost / limit.amount) * 100);

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'accommodation':
        return <Hotel className="w-4 h-4 text-emerald-600" />;
      case 'food':
        return <Utensils className="w-4 h-4 text-orange-600" />;
      case 'activities':
      case 'activity':
        return <Compass className="w-4 h-4 text-indigo-600" />;
      case 'transport':
      case 'transportation':
        return <Bus className="w-4 h-4 text-sky-600" />;
      default:
        return <Sparkles className="w-4 h-4 text-purple-600" />;
    }
  };

  const getCategoryTheme = (category: string) => {
    switch (category.toLowerCase()) {
      case 'accommodation':
        return { bg: 'bg-emerald-50 border-emerald-100', text: 'text-emerald-700', activeBg: 'bg-emerald-600' };
      case 'food':
        return { bg: 'bg-orange-50 border-orange-100', text: 'text-orange-700', activeBg: 'bg-orange-600' };
      case 'activities':
      case 'activity':
        return { bg: 'bg-indigo-50 border-indigo-100', text: 'text-indigo-700', activeBg: 'bg-indigo-600' };
      case 'transport':
      case 'transportation':
        return { bg: 'bg-sky-50 border-sky-100', text: 'text-sky-700', activeBg: 'bg-sky-600' };
      default:
        return { bg: 'bg-purple-50 border-purple-100', text: 'text-purple-700', activeBg: 'bg-purple-600' };
    }
  };

  return (
    <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-slate-800 text-base">Student Budget Analytics</h3>
          <p className="text-xs text-slate-500 font-sans mt-0.5">Category breakdowns and limit validations</p>
        </div>
        
        {isOverBudget ? (
          <div className="flex items-center gap-1 bg-amber-50 text-amber-800 px-2.5 py-1 rounded-full text-xs font-medium border border-amber-100">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Budget Exceeded</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-full text-xs font-medium border border-emerald-100">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>On-Track Budget</span>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5 mb-5">
        <div className="flex justify-between text-xs font-sans">
          <span className="text-slate-500">Spent: <span className="font-mono text-slate-700 font-semibold">${estimatedTotalCost}</span> / {limit.amount} {currency}</span>
          <span className="font-mono text-slate-500 font-medium">{ratio.toFixed(0)}%</span>
        </div>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${isOverBudget ? 'bg-amber-500' : 'bg-indigo-600'}`}
            style={{ width: `${ratio}%` }}
          />
        </div>
        <p className="text-[10.5px] italic text-slate-500 font-sans text-right">
          Limit based on {limit.label}
        </p>
      </div>

      {/* Grid of category tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {costBreakdown.map((item, index) => {
          const theme = getCategoryTheme(item.category);
          const percent = estimatedTotalCost > 0 ? (item.amount / estimatedTotalCost) * 100 : 0;
          return (
            <div key={index} className={`flex flex-col border ${theme.bg} rounded-xl p-3.5 transition-all hover:scale-[1.02]`}>
              <div className="flex items-center justify-between mb-2">
                <span className="p-1.5 rounded-lg bg-white shadow-xs">
                  {getCategoryIcon(item.category)}
                </span>
                <span className="text-[10px] font-mono text-slate-500 font-medium">
                  {percent.toFixed(0)}%
                </span>
              </div>
              
              <span className="text-[10px] font-sans font-bold text-slate-400 capitalize tracking-wide">
                {item.category}
              </span>
              <span className="text-lg font-mono font-bold text-slate-800 tracking-tight mt-0.5">
                ${item.amount}
              </span>
              <p className="text-[10.5px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                {item.explanation}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

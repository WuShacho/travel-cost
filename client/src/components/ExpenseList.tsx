import type { Expense, Currency } from '../types';
import { Receipt, Plus } from '@phosphor-icons/react';
import ExpenseItem from './ExpenseItem';

interface ExpenseListProps {
  expenses: Expense[];
  currencies: Currency[];
  people: string[];
  onUpdate: (id: string, updates: Partial<Expense>) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

export default function ExpenseList({
  expenses,
  currencies,
  people,
  onUpdate,
  onDelete,
  onAdd,
}: ExpenseListProps) {
  if (expenses.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl glass-card flex items-center justify-center">
          <Receipt size={32} weight="duotone" className="text-inkSoft/50" />
        </div>
        <p className="font-serif text-base text-inkSoft">还没有花费记录</p>
        <p className="text-xs text-inkSoft/60 mt-1">上传截图或手动添加花费</p>
        <button
          onClick={onAdd}
          className="mt-5 px-5 py-2 border border-dashed border-[#E5E7EB] rounded-lg text-accentDark hover:bg-accent/10 hover:border-accent/30 transition-colors text-sm font-medium"
        >
          + 手动添加花费
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Table header */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-2 font-sans text-xs text-inkSoft uppercase tracking-wider">
        <div className="flex-1 min-w-[120px]">描述</div>
        <div className="w-24 text-right">金额</div>
        <div className="w-[100px]">货币</div>
        <div className="w-24 text-right">人民币</div>
        <div className="w-20 text-center">类型</div>
        <div className="w-8" />
      </div>

      {/* Expense items */}
      {expenses.map((expense, index) => (
        <ExpenseItem
          key={expense.id}
          expense={expense}
          currencies={currencies}
          people={people}
          onUpdate={onUpdate}
          onDelete={onDelete}
          index={index}
        />
      ))}

      {/* Add button */}
      <button
        onClick={onAdd}
        className="w-full py-3 border border-dashed border-[#E5E7EB] rounded-xl text-accentDark hover:bg-accent/10 hover:border-accent/30 transition-colors text-sm font-medium flex items-center justify-center gap-1"
      >
        <Plus size={16} weight="bold" />
        手动添加花费
      </button>
    </div>
  );
}

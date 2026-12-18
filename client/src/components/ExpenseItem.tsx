import type { Expense, Currency } from '../types';
import { X } from '@phosphor-icons/react';

interface ExpenseItemProps {
  expense: Expense;
  currencies: Currency[];
  people: string[];
  onUpdate: (id: string, updates: Partial<Expense>) => void;
  onDelete: (id: string) => void;
  index: number;
}

export default function ExpenseItem({
  expense,
  currencies,
  people,
  onUpdate,
  onDelete,
  index,
}: ExpenseItemProps) {
  return (
    <div
      className="flex flex-wrap items-center gap-3 p-4 glass-card rounded-xl hover-lift animate-slide-up"
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      {/* 描述 */}
      <input
        type="text"
        value={expense.description}
        onChange={(e) => onUpdate(expense.id, { description: e.target.value })}
        placeholder="花费描述"
        className="flex-1 min-w-[120px] px-2 py-1.5 text-sm input-underline"
      />

      {/* 金额 */}
      <input
        type="number"
        value={expense.amount || ''}
        onChange={(e) => onUpdate(expense.id, { amount: parseFloat(e.target.value) || 0 })}
        placeholder="金额"
        className="w-24 px-2 py-1.5 text-sm input-underline text-right"
      />

      {/* 货币选择 */}
      <select
        value={expense.currency}
        onChange={(e) => onUpdate(expense.id, { currency: e.target.value })}
        className="w-[100px] px-2 py-1.5 text-sm input-underline bg-transparent cursor-pointer"
      >
        {currencies.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} - {c.name}
          </option>
        ))}
      </select>

      {/* 人民币换算 */}
      <div className="w-24 text-right text-sm text-ink/70 font-medium">
        ¥{expense.amountInCNY.toFixed(2)}
      </div>

      {/* 类型切换 - pill shaped */}
      <div className="flex rounded-full overflow-hidden border border-[#E5E7EB]">
        <button
          onClick={() => onUpdate(expense.id, { type: 'personal' })}
          className={`px-3 py-1.5 text-xs font-medium transition-all duration-200 rounded-l-full ${
            expense.type === 'personal'
              ? 'bg-primary text-white'
              : 'bg-transparent text-inkSoft hover:text-ink'
          }`}
        >
          个人
        </button>
        <button
          onClick={() => onUpdate(expense.id, { type: 'shared' })}
          className={`px-3 py-1.5 text-xs font-medium transition-all duration-200 rounded-r-full ${
            expense.type === 'shared'
              ? 'bg-accent text-white'
              : 'bg-transparent text-inkSoft hover:text-accentDark'
          }`}
        >
          共用
        </button>
      </div>

      {/* 人名选择（仅个人类型时显示） */}
      {expense.type === 'personal' && (
        <select
          value={expense.personName || ''}
          onChange={(e) => onUpdate(expense.id, { personName: e.target.value })}
          className="w-20 px-1 py-1.5 text-xs input-underline bg-transparent cursor-pointer"
        >
          <option value="">谁的花费</option>
          {people.map((name, i) => {
            const displayName = name || `人员${i + 1}`;
            return (
              <option key={i} value={displayName}>{displayName}</option>
            );
          })}
        </select>
      )}

      {/* 付款人选择（个人和共用类型都显示） */}
      <select
        value={expense.payer || ''}
        onChange={(e) => onUpdate(expense.id, { payer: e.target.value })}
        className="w-20 px-1 py-1.5 text-xs input-underline bg-transparent cursor-pointer"
      >
        <option value="">谁付的款</option>
        {people.map((name, i) => {
          const displayName = name || `人员${i + 1}`;
          return (
            <option key={i} value={displayName}>{displayName}</option>
          );
        })}
      </select>

      {/* OCR badge */}
      {expense.source === 'ocr' && (
        <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] text-accentDark font-medium bg-accent/10 rounded-full">
          <span className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse" />
          OCR
        </span>
      )}

      {/* 删除按钮 - ghost icon */}
      <button
        onClick={() => onDelete(expense.id)}
        className="p-1.5 text-inkSoft/40 hover:text-danger hover:bg-danger/10 rounded-lg transition-colors"
        title="删除"
      >
        <X size={16} weight="bold" />
      </button>
    </div>
  );
}

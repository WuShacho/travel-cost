import type { SummaryData } from '../types';
import { formatCNY } from '../utils/format';
import { Calculator, ArrowRight, Bank } from '@phosphor-icons/react';

interface SummaryPanelProps {
  summary: SummaryData;
  onPersonCountChange: (count: number) => void;
  people: string[];
  onPersonNameChange: (index: number, name: string) => void;
}

export default function SummaryPanel({
  summary,
  onPersonCountChange,
  people,
  onPersonNameChange,
}: SummaryPanelProps) {
  return (
    <div className="glass-card rounded-2xl p-6 glow-shadow border-[#E5E7EB] text-ink relative overflow-hidden">
      {/* Decorative glow */}
      <div className="absolute top-0 right-0 w-40 h-40 bg-accent/5 rounded-full blur-3xl pointer-events-none" />

      <h2 className="font-serif text-lg font-semibold mb-4 flex items-center gap-2 text-accentDark relative">
        <Calculator size={20} weight="duotone" />
        费用汇总
      </h2>

      {/* Hero: 人均花费（共用人均） */}
      <div className="bg-[#F3F4F6] rounded-xl p-4 mb-4 border border-[#E5E7EB] relative">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-inkSoft text-sm">人均花费（共用）</p>
            <p className="font-serif text-3xl font-bold mt-1 gradient-text-amber">
              {formatCNY(summary.perPersonCNY)}
            </p>
            <p className="text-inkSoft/60 text-xs mt-1">
              = 共用 {formatCNY(summary.sharedTotalCNY)} ÷ {summary.personCount} 人
            </p>
          </div>

          {/* Person count stepper */}
          <div className="flex items-center gap-2 bg-[#F3F4F6] rounded-xl px-3 py-2 relative z-10 border border-[#E5E7EB]">
            <button
              onClick={() => onPersonCountChange(Math.max(1, summary.personCount - 1))}
              className="w-8 h-8 bg-accent/10 hover:bg-accent/20 rounded-lg flex items-center justify-center font-bold text-accentDark transition-all hover:scale-110 active:scale-95 cursor-pointer"
            >
              −
            </button>
            <div className="text-center min-w-[40px]">
              <p className="text-xl font-bold text-accentDark">{summary.personCount}</p>
              <p className="text-inkSoft/60 text-[10px]">人</p>
            </div>
            <button
              onClick={() => onPersonCountChange(summary.personCount + 1)}
              className="w-8 h-8 bg-accent/10 hover:bg-accent/20 rounded-lg flex items-center justify-center font-bold text-accentDark transition-all hover:scale-110 active:scale-95 cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* 人员名单 */}
      <div className="bg-[#F3F4F6] rounded-xl p-3 mb-4 border border-[#E5E7EB]">
        <p className="text-inkSoft/60 text-xs mb-2">旅行人员</p>
        <div className="flex flex-wrap gap-2">
          {people.map((name, i) => (
            <input
              key={i}
              type="text"
              value={name}
              onChange={(e) => onPersonNameChange(i, e.target.value)}
              placeholder={`人员${i + 1}`}
              className="w-20 px-2 py-1 text-xs input-underline text-ink/80 placeholder:text-inkSoft/30"
            />
          ))}
        </div>
      </div>

      {/* Three stats with dividers */}
      <div className="grid grid-cols-3 gap-0 mb-4">
        <div className="text-center px-2">
          <p className="text-inkSoft/60 text-xs">总花费</p>
          <p className="text-sm font-bold mt-1 text-amount-stat">{formatCNY(summary.totalCNY)}</p>
        </div>
        <div className="text-center px-2 border-l border-r border-[#E5E7EB]">
          <p className="text-inkSoft/60 text-xs">个人花费</p>
          <p className="text-sm font-bold mt-1 text-amount-stat">{formatCNY(summary.personalTotalCNY)}</p>
        </div>
        <div className="text-center px-2">
          <p className="text-inkSoft/60 text-xs">共用花费</p>
          <p className="text-sm font-bold mt-1 text-amount-stat">{formatCNY(summary.sharedTotalCNY)}</p>
        </div>
      </div>

      {/* Per-person breakdown */}
      {summary.personBreakdown.length > 0 && (
        <div className="bg-[#F3F4F6] rounded-xl p-4 mb-4 border border-[#E5E7EB]">
          <p className="text-accentDark/80 text-sm mb-3 font-serif">个人花费明细（含共用分摊）</p>
          <div className="space-y-3">
            {summary.personBreakdown.map((p, i) => (
              <div
                key={p.name}
                className="animate-slide-up"
                style={{ animationDelay: `${i * 0.08}s` }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-2 text-ink/80 text-sm font-medium">
                    <span className="w-2 h-2 bg-accent rounded-full" />
                    {p.name}
                  </span>
                  <span className="text-amount-gold font-serif font-bold text-base">
                    {formatCNY(p.totalAmount)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-inkSoft/60 ml-4">
                  <span>个人 {formatCNY(p.personalAmount)}</span>
                  <span className="text-accentDark/40">+</span>
                  <span>共用 {formatCNY(p.sharedAmount)}</span>
                </div>
                <div className="mt-1.5 ml-4 h-1 bg-[#F3F4F6] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-ink to-accent"
                    style={{
                      width: `${summary.totalCNY > 0 ? (p.totalAmount / summary.totalCNY) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 结算建议 */}
      <div className="bg-gradient-to-br from-accent/5 to-black/5 rounded-xl p-4 border border-accent/15 relative">
        <p className="text-accentDark text-sm mb-3 font-serif flex items-center gap-2">
          <Bank size={16} weight="duotone" />
          结算建议
        </p>
        {summary.settlements.length > 0 ? (
          <div className="space-y-2">
            {summary.settlements.map((s, i) => (
              <div
                key={i}
                className="flex items-center gap-2 bg-[#F3F4F6] rounded-lg px-3 py-2 animate-slide-up border border-[#E5E7EB]"
                style={{ animationDelay: `${i * 0.06}s` }}
              >
                <span className="text-ink/80 text-sm font-medium">{s.from}</span>
                <ArrowRight size={16} weight="bold" className="text-accent/60 shrink-0" />
                <span className="text-ink/80 text-sm font-medium">{s.to}</span>
                <span className="ml-auto text-amount-gold font-serif font-bold text-sm">
                  {formatCNY(s.amount)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-inkSoft/50 text-xs text-center py-2">
            {summary.totalCNY > 0
              ? '在花费中填写「谁付的款」即可生成结算建议'
              : '暂无需要结算的费用'}
          </p>
        )}
      </div>
    </div>
  );
}

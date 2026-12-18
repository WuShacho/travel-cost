import type { Expense, SummaryData, Task } from '../types';

/**
 * 生成备忘录文本内容（用于 navigator.share() 导出到 iOS 备忘录）
 * 第一行为标题，iOS 备忘录会自动将其作为备忘录标题
 */
export function generateNoteText(
  expenses: Expense[],
  summary: SummaryData,
  task: Task | undefined
): string {
  const title = task?.name || '旅行花费';
  const dateStr = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  let text = `${title}\n`;
  text += `创建时间：${dateStr}\n\n`;
  text += `花费明细\n`;

  for (const e of expenses) {
    const typeLabel = e.type === 'personal' ? '个人' : '共用';
    text += `${e.description} | ${e.amount} ${e.currency} | ¥${e.amountInCNY.toFixed(2)} | ${typeLabel} | ${e.personName || '-'} | ${e.payer || '-'}\n`;
  }

  text += `\n总计：¥${summary.totalCNY.toFixed(2)}\n`;

  if (summary.personBreakdown.length > 0) {
    text += `\n个人花费明细（含共用分摊）\n`;
    for (const p of summary.personBreakdown) {
      text += `${p.name}: 个人 ¥${p.personalAmount.toFixed(2)} + 共用 ¥${p.sharedAmount.toFixed(2)} = ¥${p.totalAmount.toFixed(2)}\n`;
    }
  }

  if (summary.settlements.length > 0) {
    text += `\n结算建议\n`;
    for (const s of summary.settlements) {
      text += `${s.from} → ${s.to}: ¥${s.amount.toFixed(2)}\n`;
    }
  }

  // 元数据（用于再导入时恢复完整信息）
  if (task?.people && task.people.length > 0) {
    text += `\n---meta---\n`;
    text += `people:${task.people.join(',')}\n`;
    text += `personCount:${task.personCount}\n`;
  }

  return text;
}

/**
 * 检测当前环境是否支持 navigator.share（移动端浏览器）
 */
export function canUseShareAPI(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

// 异步执行 AppleScript（直接调用 osascript，不经过 shell，避免 ETIMEDOUT）
async function runAppleScript(script: string, timeoutMs: number = 30000): Promise<string> {
  const { stdout } = await execFileAsync('osascript', ['-e', script], {
    timeout: timeoutMs,
    encoding: 'utf-8',
    maxBuffer: 10 * 1024 * 1024,
  });
  return stdout;
}

export interface NoteExpense {
  description: string;
  amount: number;
  currency: string;
  amountInCNY: number;
  type: 'personal' | 'shared';
  personName?: string;
  payer?: string;
}

export interface NoteData {
  title: string;
  expenses: NoteExpense[];
  totalCNY: number;
  personalTotalCNY: number;
  sharedTotalCNY: number;
  personCount: number;
  perPersonCNY: number;
  people?: string[];
  personBreakdown?: Array<{ name: string; personalAmount: number; sharedAmount: number; totalAmount: number }>;
  settlements?: Array<{ from: string; to: string; amount: number }>;
}

// HTML转义
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 格式化金额
function formatAmount(value: number): string {
  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// 生成备忘录HTML内容
function generateNoteHtml(data: NoteData): string {
  const dateStr = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  let html = `<h1 style="font-weight:bold;">${escapeHtml(data.title)}</h1>`;
  html += `<p>创建时间：${dateStr}</p>`;
  html += '<div><br></div>';

  // 花费明细表格
  html += '<h2>花费明细</h2>';
  html += '<table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;">';
  html += '<tr><th>描述</th><th>原始金额</th><th>人民币 (¥)</th><th>类型</th><th>归属</th><th>付款人</th></tr>';

  for (const expense of data.expenses) {
    const typeLabel = expense.type === 'personal' ? '个人' : '共用';
    const typeColor = expense.type === 'personal' ? '#2A4D3E' : '#7A6F5D';
    html += '<tr>';
    html += `<td>${escapeHtml(expense.description)}</td>`;
    html += `<td>${formatAmount(expense.amount)} ${escapeHtml(expense.currency)}</td>`;
    html += `<td>¥${formatAmount(expense.amountInCNY)}</td>`;
    html += `<td><span style="color:${typeColor};">${typeLabel}</span></td>`;
    html += `<td>${escapeHtml(expense.personName || '-')}</td>`;
    html += `<td>${escapeHtml(expense.payer || '-')}</td>`;
    html += '</tr>';
  }

  html += '</table>';

  // 汇总信息
  html += '<h2>费用汇总</h2>';
  html += '<table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;">';
  html += `<tr><td>总花费</td><td><strong>¥${formatAmount(data.totalCNY)}</strong></td></tr>`;
  html += `<tr><td>个人花费</td><td>¥${formatAmount(data.personalTotalCNY)}</td></tr>`;
  html += `<tr><td>共用花费</td><td>¥${formatAmount(data.sharedTotalCNY)}</td></tr>`;
  html += `<tr><td>旅行人数</td><td>${data.personCount} 人</td></tr>`;
  html += `<tr><td>人均花费（共用）</td><td>¥${formatAmount(data.perPersonCNY)}</td></tr>`;
  html += '</table>';

  // 个人花费明细（含共用分摊）
  if (data.personBreakdown && data.personBreakdown.length > 0) {
    html += '<h2>个人花费明细（含共用分摊）</h2>';
    html += '<table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;">';
    html += '<tr><th>姓名</th><th>个人花费 (¥)</th><th>共用分摊 (¥)</th><th>合计 (¥)</th></tr>';
    for (const p of data.personBreakdown) {
      html += '<tr>';
      html += `<td>${escapeHtml(p.name)}</td>`;
      html += `<td>¥${formatAmount(p.personalAmount)}</td>`;
      html += `<td>¥${formatAmount(p.sharedAmount)}</td>`;
      html += `<td><strong style="color:#2A4D3E;">¥${formatAmount(p.totalAmount)}</strong></td>`;
      html += '</tr>';
    }
    html += '</table>';
  }

  // 结算建议
  if (data.settlements && data.settlements.length > 0) {
    html += '<h2>结算建议</h2>';
    html += '<table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;">';
    html += '<tr><th>转出</th><th>转入</th><th>金额 (¥)</th></tr>';
    for (const s of data.settlements) {
      html += '<tr>';
      html += `<td>${escapeHtml(s.from)}</td>`;
      html += `<td>${escapeHtml(s.to)}</td>`;
      html += `<td><strong style="color:#C7A45A;">¥${formatAmount(s.amount)}</strong></td>`;
      html += '</tr>';
    }
    html += '</table>';
  }

  // 隐藏元数据（用于再导入时恢复完整信息）
  if (data.people && data.people.length > 0) {
    const peopleStr = data.people.map((p) => escapeHtml(p)).join(',');
    html += `<!-- meta:people:${peopleStr} -->`;
    html += `<!-- meta:personCount:${data.personCount} -->`;
  }

  return html;
}

// 列出备忘录文件夹
export async function listNoteFolders(): Promise<{ success: boolean; folders: string[]; account: string }> {
  // 优先尝试 iCloud 账户
  try {
    const script = `tell application "Notes"
  set output to ""
  repeat with f in (every folder of account "iCloud")
    set output to output & (name of f) & linefeed
  end repeat
  return output
end tell`;

    const result = await runAppleScript(script, 15000);
    const folders = result.trim().split('\n').filter((l) => l.trim());
    return { success: true, folders, account: 'iCloud' };
  } catch {
    // 回退到本地账户
    try {
      const script = `tell application "Notes"
  set output to ""
  repeat with f in (every folder)
    set output to output & (name of f) & linefeed
  end repeat
  return output
end tell`;

      const result = await runAppleScript(script, 15000);
      const folders = result.trim().split('\n').filter((l) => l.trim());
      return { success: true, folders, account: '本地' };
    } catch (error) {
      console.error('列出备忘录文件夹失败:', error);
      return { success: false, folders: [], account: '' };
    }
  }
}

// 执行AppleScript创建备忘录（支持指定文件夹）
export async function createNote(data: NoteData, folderName?: string): Promise<{ success: boolean; message: string }> {
  try {
    const html = generateNoteHtml(data);
    const escapedHtml = html.replace(/"/g, '\\"');
    const escapedTitle = data.title.replace(/"/g, '\\"');
    const escapedFolder = folderName ? folderName.replace(/"/g, '\\"') : '';

    // 根据是否指定文件夹构建不同的脚本
    let script: string;
    if (folderName) {
      script = `tell application "Notes"
  set noteTitle to "${escapedTitle}"
  set noteBody to "${escapedHtml}"
  tell account "iCloud"
    tell folder "${escapedFolder}"
      make new note with properties {body:noteBody}
    end tell
  end tell
end tell`;
    } else {
      script = `tell application "Notes"
  set noteTitle to "${escapedTitle}"
  set noteBody to "${escapedHtml}"
  tell account "iCloud"
    make new note with properties {body:noteBody}
  end tell
end tell`;
    }

    await runAppleScript(script, 30000);
    return { success: true, message: folderName ? `备忘录创建成功（${folderName}）` : '备忘录创建成功' };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);

    // 如果iCloud账户失败，尝试使用本地账户
    try {
      const html = generateNoteHtml(data);
      const escapedHtml = html.replace(/"/g, '\\"');
      const escapedTitle = data.title.replace(/"/g, '\\"');
      const escapedFolder = folderName ? folderName.replace(/"/g, '\\"') : '';

      let script: string;
      if (folderName) {
        script = `tell application "Notes"
  set noteTitle to "${escapedTitle}"
  set noteBody to "${escapedHtml}"
  tell folder "${escapedFolder}"
    make new note with properties {body:noteBody}
  end tell
end tell`;
      } else {
        script = `tell application "Notes"
  set noteTitle to "${escapedTitle}"
  set noteBody to "${escapedHtml}"
  make new note with properties {body:noteBody}
end tell`;
      }

      await runAppleScript(script, 30000);
      return { success: true, message: folderName ? `备忘录创建成功（本地账户 - ${folderName}）` : '备忘录创建成功（本地账户）' };
    } catch (fallbackError) {
      return {
        success: false,
        message: `创建备忘录失败: ${errorMsg}`,
      };
    }
  }
}

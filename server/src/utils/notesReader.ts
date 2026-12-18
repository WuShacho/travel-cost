import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

// 异步执行 AppleScript（直接调用 osascript，不经过 shell）
async function runAppleScript(script: string, timeoutMs: number = 30000): Promise<string> {
  const { stdout } = await execFileAsync('osascript', ['-e', script], {
    timeout: timeoutMs,
    encoding: 'utf-8',
    maxBuffer: 10 * 1024 * 1024,
  });
  return stdout;
}

export interface TravelNote {
  id: string;
  title: string;
  modificationDate: string;
  folder: string;
}

export interface ParsedExpense {
  description: string;
  amount: number;
  currency: string;
  amountInCNY: number;
  type: 'personal' | 'shared';
  personName?: string;
  payer?: string;
}

export interface ParsedNote {
  expenses: ParsedExpense[];
  people: string[];
  personCount: number;
}

// List all notes (包含文件夹信息)
export async function listAllNotes(): Promise<TravelNote[]> {
  try {
    const script = `tell application "Notes"
  set output to ""
  try
    repeat with f in (every folder of account "iCloud")
      set folderName to name of f
      if folderName is not "Recently Deleted" then
        repeat with n in (every note of f)
          set noteId to id of n
          set noteTitle to name of n
          set noteDate to modification date of n
          set output to output & folderName & tab & noteId & tab & noteTitle & tab & (noteDate as string) & linefeed
        end repeat
      end if
    end repeat
  on error
    set output to ""
    repeat with f in (every folder)
      set folderName to name of f
      if folderName is not "Recently Deleted" then
        repeat with n in (every note of f)
          set noteId to id of n
          set noteTitle to name of n
          set noteDate to modification date of n
          set output to output & folderName & tab & noteId & tab & noteTitle & tab & (noteDate as string) & linefeed
        end repeat
      end if
    end repeat
  end try
  return output
end tell`;

    const result = await runAppleScript(script, 30000);

    const lines = result.trim().split('\n').filter((l) => l.trim());
    const notes: TravelNote[] = [];

    for (const line of lines) {
      const parts = line.split('\t');
      if (parts.length >= 4) {
        notes.push({
          folder: parts[0].trim(),
          id: parts[1].trim(),
          title: parts[2].trim(),
          modificationDate: parts[3].trim(),
        });
      }
    }

    return notes;
  } catch (error) {
    console.error('列出备忘录失败:', error);
    return [];
  }
}

// Read the HTML body of a specific note by ID
export async function readNoteBody(noteId: string): Promise<string> {
  try {
    const script = `tell application "Notes"
  set targetNote to the first note whose id is "${noteId}"
  return body of targetNote
end tell`;

    const result = await runAppleScript(script, 30000);
    return result;
  } catch (error) {
    console.error('读取备忘录内容失败:', error);
    throw new Error('无法读取备忘录内容');
  }
}

// Parse HTML body to extract expense data and people info
export function parseNoteHtml(html: string): ParsedNote {
  const expenses: ParsedExpense[] = [];

  // Decode HTML entities
  function decodeHtml(text: string): string {
    return text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .trim();
  }

  // Strip all HTML tags from text, leaving only plain text
  function stripTags(html: string): string {
    return html.replace(/<[^>]*>/g, '');
  }

  // Match individual cells: <td> or <th> with nested content
  const cellRegex = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;

  // 从一行 HTML 中提取所有单元格文本
  function extractCells(rowContent: string): string[] {
    const cells: string[] = [];
    cellRegex.lastIndex = 0;
    let cellMatch: RegExpExecArray | null;
    while ((cellMatch = cellRegex.exec(rowContent)) !== null) {
      cells.push(decodeHtml(stripTags(cellMatch[1])));
    }
    return cells;
  }

  // 解析单个表格内的行，提取花费数据
  function parseTableRows(tableHtml: string): ParsedExpense[] {
    const result: ParsedExpense[] = [];
    const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let rowMatch: RegExpExecArray | null;

    while ((rowMatch = rowRegex.exec(tableHtml)) !== null) {
      const cells = extractCells(rowMatch[1]);
      if (cells.length === 0) continue;

      // Skip header rows
      if (cells[0] === '描述' || cells[0] === '姓名' || cells[0] === '转出') {
        continue;
      }

      // Skip summary table rows (2-column rows from the summary table)
      const summaryKeywords = ['总花费', '个人花费', '共用花费', '旅行人数', '人均花费'];
      if (summaryKeywords.includes(cells[0])) {
        continue;
      }

      // Expense table rows have 4, 5, or 6 columns:
      // 4-col: 描述, 原始金额+货币, 人民币, 类型
      // 5-col: 描述, 原始金额+货币, 人民币, 类型, 归属
      // 6-col: 描述, 原始金额+货币, 人民币, 类型, 归属, 付款人
      if (cells.length >= 4) {
        const typeStr = cells[3];

        // 关键校验：类型列必须包含「个人」或「共用」，
        // 否则跳过（如个人花费明细表的「¥合计」行、结算表行等）
        if (!typeStr.includes('个人') && !typeStr.includes('共用')) {
          continue;
        }

        const description = cells[0];
        const rawAmountStr = cells[1]; // e.g., "1,994.92 CNY" or "500 JPY"
        const cnyStr = cells[2]; // e.g., "¥1,994.92"
        const personName = cells.length >= 5 ? cells[4] : ''; // name or "-"
        const payerStr = cells.length >= 6 ? cells[5] : ''; // payer or "-"

        // Parse amount and currency from rawAmountStr
        const amountMatch = rawAmountStr.match(/([\d,]+\.?\d*)\s*([A-Za-z]{3})?/);
        let amount = 0;
        let currency = 'CNY';

        if (amountMatch) {
          amount = parseFloat(amountMatch[1].replace(/,/g, ''));
          if (amountMatch[2]) {
            currency = amountMatch[2].toUpperCase();
          }
        }

        // Parse CNY amount
        const cnyMatch = cnyStr.match(/¥?\s*([\d,]+\.?\d*)/);
        let amountInCNY = 0;
        if (cnyMatch) {
          amountInCNY = parseFloat(cnyMatch[1].replace(/,/g, ''));
        }

        // Parse type
        const type: 'personal' | 'shared' = typeStr.includes('个人') ? 'personal' : 'shared';

        // Parse person name
        const name = personName === '-' || personName === '' ? undefined : personName;

        // Parse payer
        const payer = payerStr === '-' || payerStr === '' ? undefined : payerStr;

        result.push({
          description,
          amount,
          currency,
          amountInCNY,
          type,
          personName: name,
          payer,
        });
      }
    }

    return result;
  }

  // 策略：优先找到包含「描述」表头的表格（花费明细表），只解析该表
  // 这样可以排除汇总表、个人花费明细表、结算建议表的干扰
  const tableRegex = /<table[^>]*>([\s\S]*?)<\/table>/gi;
  let tableMatch: RegExpExecArray | null;
  let expenseTableHtml: string | null = null;

  while ((tableMatch = tableRegex.exec(html)) !== null) {
    const tableContent = tableMatch[1];
    // 花费明细表的表头包含「描述」和「原始金额」
    if (tableContent.includes('描述') && tableContent.includes('原始金额')) {
      expenseTableHtml = tableContent;
      break;
    }
  }

  if (expenseTableHtml) {
    // 找到了花费明细表，只解析该表
    expenses.push(...parseTableRows(expenseTableHtml));
  } else {
    // 回退：未找到包含「描述」表头的表格，解析所有表格行（兼容旧数据）
    // 但仍然依赖类型列校验来过滤非花费行
    expenses.push(...parseTableRows(html));
  }

  // 解析隐藏元数据（人员名单和人数）
  let people: string[] = [];
  let personCount = 0;

  const peopleMatch = html.match(/<!--\s*meta:people:(.*?)\s*-->/);
  if (peopleMatch) {
    people = peopleMatch[1].split(',').map((p) => decodeHtml(p)).filter((p) => p.trim());
  }

  const countMatch = html.match(/<!--\s*meta:personCount:(\d+)\s*-->/);
  if (countMatch) {
    personCount = parseInt(countMatch[1], 10);
  }

  // 回退：如果元数据不存在，从花费数据中提取人员名单
  if (people.length === 0 && expenses.length > 0) {
    const personSet = new Set<string>();
    for (const e of expenses) {
      if (e.personName && e.personName !== '-') personSet.add(e.personName);
      if (e.payer && e.payer !== '-') personSet.add(e.payer);
    }
    people = Array.from(personSet);
    personCount = people.length;
  }

  return { expenses, people, personCount };
}

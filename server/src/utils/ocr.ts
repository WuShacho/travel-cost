import { createWorker } from 'tesseract.js';

export interface OCRItem {
  amount: number;
  currency: string;
  description: string;
}

export interface OCRResult {
  items: OCRItem[];
  rawText: string;
}

// 货币符号到ISO代码的映射
const CURRENCY_SYMBOL_MAP: Record<string, string> = {
  '¥': 'CNY',
  '￥': 'CNY',
  '$': 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '₩': 'KRW',
  'HK$': 'HKD',
  'NT$': 'TWD',
  'A$': 'AUD',
  'CA$': 'CAD',
  '฿': 'THB',
  'S$': 'SGD',
};

// 支付类App中常见的分类标签（不是消费描述）
const CATEGORY_LABELS = new Set([
  '餐饮美食', '酒店旅游', '交通出行', '购物消费', '生活服务',
  '娱乐休闲', '医疗健康', '教育培训', '充值缴费', '转账退款',
  '公益捐赠', '金融保险', '投资理财', '票务出行', '日用百货',
  '数码电器', '服饰美容', '母婴亲子', '运动健身', '宠物',
  '住房物业', '通讯网络', '汽车交通', '飞机火车', '公共出行',
  '餐饮 美食', '酒店 旅游', '交通 出行', '购物 消费', '生活 服务',
  '娱乐 休闲', '医疗 健康', '教育 培训', '充值 缴费', '转账 退款',
]);

// 判断是否为时间戳行（如 "06-28 20:08" 或 "20:08" 或 "06.28" 或 "06281808"）
function isTimestamp(line: string): boolean {
  const trimmed = line.trim();
  // MM-DD HH:MM 或 MM/DD HH:MM
  if (/^\d{1,2}[-/.]\d{1,2}\s+\d{1,2}:\d{2}/.test(trimmed)) return true;
  // HH:MM
  if (/^\d{1,2}:\d{2}$/.test(trimmed)) return true;
  // YYYY-MM-DD 或 YYYY/MM/DD
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed)) return true;
  // MM-DD 或 MM/DD 或 MM.DD (日期)
  if (/^\d{1,2}[-/.]\d{1,2}$/.test(trimmed)) return true;
  // 纯数字串（可能是日期时间合并，如 06281808）
  if (/^\d{6,}$/.test(trimmed)) return true;
  return false;
}

// 判断是否为分类标签（支持OCR可能插入的空格）
function isCategoryLabel(line: string): boolean {
  const trimmed = line.trim();
  if (CATEGORY_LABELS.has(trimmed)) return true;
  // 去除空格后检查
  const noSpace = trimmed.replace(/\s/g, '');
  return CATEGORY_LABELS.has(noSpace);
}

// 判断是否为噪声行
function isNoise(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 2) return true;
  // 纯数字/符号
  if (/^[\d\s.,:|-]+$/.test(trimmed)) return true;
  // 常见无用关键词（包括订单页面标签）
  // 先去除空格再检查，因为OCR可能在汉字间插入空格（如 "实 付款"）
  const noSpaceTrimmed = trimmed.replace(/\s/g, '');
  if (/^(total|subtotal|税|合计|小计|总计|金额|amount|balance|change|找零|微信|支付宝|alipay|wechat|支付|付款|实付|结算|订单|order|#|序号|日期|入离|入住|离店|天数|晚数|time|date|更多|查看|详情|账单|交易|记录|收支|明细|评价|已完成|待付款|已付款)/i.test(noSpaceTrimmed)) return true;
  // 时间戳
  if (isTimestamp(trimmed)) return true;
  // 分类标签
  if (isCategoryLabel(trimmed)) return true;
  return false;
}

// 判断一个数字字符串是否可能是日期/时间的一部分
function isDateLikeNumber(numStr: string): boolean {
  // MM.DD 格式（如 06.28）— 检查月份1-12、日期1-31
  const dotMatch = numStr.match(/^(\d{1,2})\.(\d{1,2})$/);
  if (dotMatch) {
    const month = parseInt(dotMatch[1]);
    const day = parseInt(dotMatch[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return true;
  }
  // MM-DD 格式
  const dashMatch = numStr.match(/^(\d{1,2})-(\d{1,2})$/);
  if (dashMatch) {
    const month = parseInt(dashMatch[1]);
    const day = parseInt(dashMatch[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return true;
  }
  // 纯数字串6位以上（如 06281808）
  if (/^\d{6,}$/.test(numStr)) return true;
  return false;
}

// 从一行文本中提取金额，返回金额和去掉金额后的描述文本
interface LineParseResult {
  amounts: Array<{ value: number; currency: string }>;
  description: string; // 该行去掉金额后的文本
}

function parseLine(line: string): LineParseResult {
  const amounts: Array<{ value: number; currency: string }> = [];

  // 如果行包含日期/入住/离店等关键词，不提取金额（避免日期数字被误识别为金额）
  // 先去除空格再检查，因为OCR可能在汉字间插入空格（如 "入 离 日 期"）
  const noSpaceLine = line.replace(/\s/g, '');
  if (/入离|入住|离店|天数|晚数|日期/i.test(noSpaceLine)) {
    return { amounts: [], description: line.trim() };
  }

  // 移除行首的常见标签前缀（如"交易描述"、"结算金额"等）
  // OCR可能在汉字间插入空格，所以用灵活匹配
  const labelsToRemove = [
    '交易描述', '结算金额', '实付款', '订单金额', '消费金额',
    '支付金额', '交易金额', '商品名称', '商品描述', '商户名称',
    '商户名', '订单编号', '交易编号', '商品明细', '消费明细',
  ];
  let cleanedLine = line;
  for (const label of labelsToRemove) {
    if (noSpaceLine.startsWith(label)) {
      // 构建灵活匹配的正则（每个字符间允许空格）
      const regex = new RegExp('^' + label.split('').join('\\s*') + '\\s*', 'i');
      cleanedLine = cleanedLine.replace(regex, '');
      break;
    }
  }

  // 1. 匹配带货币符号的金额: ¥100, $50.00, HK$200, -¥120.00 等
  // 注意：在 cleanedLine（标签移除后）上执行，确保 match[0] 与 cleanedLine 一致
  const symbolRegex = /(-?)\s*((?:HK|NT|A|CA|S)?\$|¥|￥|￡|€|₩|฿)\s*([\d,]+\.?\d*)/gi;
  let match;
  while ((match = symbolRegex.exec(cleanedLine)) !== null) {
    const valueStr = match[3].replace(/,/g, '');
    const value = parseFloat(valueStr);
    if (!isNaN(value) && value > 0) {
      const symbol = match[2].trim();
      const currency = CURRENCY_SYMBOL_MAP[symbol.toUpperCase()] || CURRENCY_SYMBOL_MAP[symbol] || 'USD';
      // 有小数点的金额向上取整（如 43.52 → 44）
      amounts.push({ value: Math.ceil(value), currency });
      // 从描述中移除匹配到的金额部分
      cleanedLine = cleanedLine.replace(match[0], '');
    }
  }

  // 2. 如果没有找到带符号的金额，匹配负号金额: -120.00, -120, - 120.00
  // 使用 (?<!\d) 排除日期中的横线（如 "07-03" 中的 -03 不会被误匹配）
  if (amounts.length === 0) {
    const negativeRegex = /(?<!\d)-\s*([\d,]+(?:\.\d+)?)(?!\d)/g;
    while ((match = negativeRegex.exec(cleanedLine)) !== null) {
      const valueStr = match[1].replace(/,/g, '');
      const value = parseFloat(valueStr);
      if (!isNaN(value) && value > 0 && !isDateLikeNumber(match[1])) {
        amounts.push({ value: Math.ceil(value), currency: 'CNY' });
        cleanedLine = cleanedLine.replace(match[0], '');
      }
    }
  }

  // 3. 如果还没找到金额，匹配纯数字金额（排除日期/时间）
  if (amounts.length === 0 && !isTimestamp(cleanedLine)) {
    // 先移除时间格式数字
    const cleanedForNumbers = cleanedLine
      .replace(/\d{1,2}:\d{2}/g, '')      // HH:MM
      .replace(/\b(0?[1-9]|1[0-2])[-/.](0?[1-9]|[12][0-9]|3[01])\b/g, '') // 日期 MM.DD（精确匹配月份和日期范围）
      .replace(/\d{4}[-/.]\d{1,2}([-/.]\d{1,4})?/g, '') // YYYY-MM-DD
      .replace(/\b\d{6,}\b/g, '');         // 长数字串

    // 3a. 匹配带小数点的金额: 120.00, 1,200.00, 120.5
    const decimalRegex = /([\d,]+\.\d{1,2})(?!\d)/g;
    while ((match = decimalRegex.exec(cleanedForNumbers)) !== null) {
      const valueStr = match[1].replace(/,/g, '');
      const value = parseFloat(valueStr);
      if (!isNaN(value) && value > 0 && !isDateLikeNumber(match[1])) {
        amounts.push({ value: Math.ceil(value), currency: 'CNY' });
        cleanedLine = cleanedLine.replace(match[0], '');
      }
    }

    // 注意：不匹配纯整数金额（如 150），因为容易误识别日期/序号/订单号等数字
    // 支付App的金额通常带小数点（如 150.00）或货币符号（如 ¥150）
  }

  // 清理描述文本
  const description = cleanedLine
    .replace(/\(-\)/g, '')                          // 移除 OCR 噪声 "(-)"
    .replace(/\(\)/g, '')                           // 移除空括号
    .replace(/[-]\s*[\d,]+\.?\d*\s*(元)?/g, '') // 移除残留的数字金额
    .replace(/\s+/g, ' ')                        // 合并多余空格
    .trim();

  return { amounts, description };
}

export async function recognizeImage(imageBuffer: Buffer): Promise<OCRResult> {
  const worker = await createWorker(['chi_sim', 'eng']);

  try {
    const { data } = await worker.recognize(imageBuffer);
    // 预处理：修复OCR常见误识别
    // ¥ 被 Tesseract 误识别为多种字符（Y, y, v, V, "yx 等），需要统一修复
    // 通用策略：引号+字母+数字 → ¥，行首/空格+单个字母+数字 → ¥
    // 这样覆盖所有单个字母被误识别为¥的情况
    const text = data.text
      .replace(/[\u201c\u201d\u2018\u2019"'][A-Za-z]x?(?=\d)/g, '¥')   // 引号+字母+可选x → ¥
      .replace(/(^|\s)[A-Za-z](?=\d)/gm, '$1¥'); // 行首/空格+单个字母 → 前缀+¥
    const lines = text.split('\n').filter((l) => l.trim().length > 0);

    const items: OCRItem[] = [];
    const usedDescLines = new Set<number>();

    // 第一遍：处理每行，提取金额和同行描述
    const lineResults: Array<{
      lineIndex: number;
      amounts: Array<{ value: number; currency: string }>;
      description: string;
    }> = [];

    for (let i = 0; i < lines.length; i++) {
      const result = parseLine(lines[i]);
      lineResults.push({
        lineIndex: i,
        amounts: result.amounts,
        description: result.description,
      });
    }

    // 第二遍：为每个金额配对描述
    for (const lineResult of lineResults) {
      for (const amount of lineResult.amounts) {
        let description = '';

        // 优先使用同行的描述
        if (lineResult.description && !isNoise(lineResult.description)) {
          description = lineResult.description;
          usedDescLines.add(lineResult.lineIndex);
        }

        // 如果同行没有描述，向上搜索最近的描述行
        if (!description) {
          for (let j = lineResult.lineIndex - 1; j >= 0; j--) {
            if (usedDescLines.has(j)) continue;
            const descLine = lineResults[j]?.description || lines[j].trim();
            if (descLine && !isNoise(descLine)) {
              description = descLine;
              usedDescLines.add(j);
              break;
            }
          }
        }

        // 如果向上没找到，向下搜索
        if (!description) {
          for (let j = lineResult.lineIndex + 1; j < lines.length; j++) {
            if (usedDescLines.has(j)) continue;
            const descLine = lineResults[j]?.description || lines[j].trim();
            if (descLine && !isNoise(descLine)) {
              description = descLine;
              usedDescLines.add(j);
              break;
            }
          }
        }

        items.push({
          amount: amount.value,
          currency: amount.currency,
          description: description || '（未识别描述，请手动填写）',
        });
      }
    }

    return {
      items,
      rawText: text,
    };
  } finally {
    await worker.terminate();
  }
}

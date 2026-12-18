// 汇率获取与缓存模块
// 主API: frankfurter.dev（基于欧洲央行汇率数据，免费、无需API Key）
// 备用API: open.er-api.com（支持更多货币，免费、无需API Key）

const FRANKFURTER_BASE = 'https://api.frankfurter.dev/v1';
const FALLBACK_BASE = 'https://open.er-api.com/v6';
const CACHE_TTL = 60 * 60 * 1000; // 1小时缓存

// 缓存: { [fromCurrency]: { rate: number, timestamp: number } }
const rateCache = new Map<string, { rate: number; timestamp: number }>();

// 支持的货币列表
export const SUPPORTED_CURRENCIES: Record<string, { name: string; symbol: string }> = {
  CNY: { name: '人民币', symbol: '¥' },
  USD: { name: '美元', symbol: '$' },
  EUR: { name: '欧元', symbol: '€' },
  JPY: { name: '日元', symbol: '¥' },
  GBP: { name: '英镑', symbol: '£' },
  KRW: { name: '韩元', symbol: '₩' },
  HKD: { name: '港币', symbol: 'HK$' },
  TWD: { name: '新台币', symbol: 'NT$' },
  THB: { name: '泰铢', symbol: '฿' },
  SGD: { name: '新加坡元', symbol: 'S$' },
  AUD: { name: '澳元', symbol: 'A$' },
  CAD: { name: '加元', symbol: 'CA$' },
  CHF: { name: '瑞士法郎', symbol: 'CHF' },
  NZD: { name: '新西兰元', symbol: 'NZ$' },
  MYR: { name: '马来西亚林吉特', symbol: 'RM' },
  IDR: { name: '印尼盾', symbol: 'Rp' },
  PHP: { name: '菲律宾比索', symbol: '₱' },
  VND: { name: '越南盾', symbol: '₫' },
  INR: { name: '印度卢比', symbol: '₹' },
  RUB: { name: '俄罗斯卢布', symbol: '₽' },
  TRY: { name: '土耳其里拉', symbol: '₺' },
  AED: { name: '阿联酋迪拉姆', symbol: 'د.إ' },
  BRL: { name: '巴西雷亚尔', symbol: 'R$' },
  MXN: { name: '墨西哥比索', symbol: '$' },
  ZAR: { name: '南非兰特', symbol: 'R' },
  SEK: { name: '瑞典克朗', symbol: 'kr' },
  NOK: { name: '挪威克朗', symbol: 'kr' },
  DKK: { name: '丹麦克朗', symbol: 'kr' },
  PLN: { name: '波兰兹罗提', symbol: 'zł' },
  CZK: { name: '捷克克朗', symbol: 'Kč' },
  HUF: { name: '匈牙利福林', symbol: 'Ft' },
  ILS: { name: '以色列新谢克尔', symbol: '₪' },
  CLP: { name: '智利比索', symbol: '$' },
  ISK: { name: '冰岛克朗', symbol: 'kr' },
  RON: { name: '罗马尼亚列伊', symbol: 'lei' },
};

// frankfurter.dev 支持的货币集合
const FRANKFURTER_CURRENCIES = new Set([
  'AUD', 'BRL', 'CAD', 'CHF', 'CNY', 'CZK', 'DKK', 'EUR', 'GBP', 'HKD',
  'HUF', 'IDR', 'ILS', 'INR', 'ISK', 'JPY', 'KRW', 'MXN', 'MYR', 'NOK',
  'NZD', 'PHP', 'PLN', 'RON', 'SEK', 'SGD', 'THB', 'TRY', 'USD', 'ZAR',
]);

// 从 frankfurter.dev 获取汇率
async function getRateFromFrankfurter(from: string, to: string): Promise<number | null> {
  try {
    const url = `${FRANKFURTER_BASE}/latest?from=${from}&to=${to}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = await response.json();
    return data.rates[to] ?? null;
  } catch {
    return null;
  }
}

// 从 open.er-api.com 获取汇率（备用，支持更多货币）
async function getRateFromFallback(from: string, to: string): Promise<number | null> {
  try {
    const url = `${FALLBACK_BASE}/latest/${from}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = await response.json();
    if (data.rates && data.rates[to]) {
      return data.rates[to];
    }
    return null;
  } catch {
    return null;
  }
}

export async function getExchangeRate(from: string, to: string = 'CNY'): Promise<number> {
  if (from === to) return 1;

  const cacheKey = `${from}_${to}`;
  const cached = rateCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.rate;
  }

  let rate: number | null = null;

  // 优先使用 frankfurter.dev（如果该货币被支持）
  if (FRANKFURTER_CURRENCIES.has(from) && FRANKFURTER_CURRENCIES.has(to)) {
    rate = await getRateFromFrankfurter(from, to);
  }

  // 如果 frankfurter 不支持或失败，使用备用 API
  if (rate === null) {
    rate = await getRateFromFallback(from, to);
  }

  if (rate === null) {
    // 如果两个API都失败但有缓存，使用过期缓存
    if (cached) {
      console.warn('汇率API失败，使用过期缓存');
      return cached.rate;
    }
    throw new Error(`无法获取 ${from} -> ${to} 的汇率`);
  }

  rateCache.set(cacheKey, { rate, timestamp: Date.now() });
  return rate;
}

export async function getMultipleRates(from: string): Promise<Record<string, number>> {
  try {
    const url = `${FRANKFURTER_BASE}/latest?from=${from}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`汇率API返回错误: ${response.status}`);
    }
    const data = await response.json();
    return data.rates;
  } catch (error) {
    throw new Error(`获取汇率列表失败: ${error}`);
  }
}

export function getCurrencyList() {
  return Object.entries(SUPPORTED_CURRENCIES).map(([code, info]) => ({
    code,
    name: info.name,
    symbol: info.symbol,
  }));
}

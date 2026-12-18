export interface Expense {
  id: string;
  description: string;
  amount: number;
  currency: string;
  amountInCNY: number;
  type: 'personal' | 'shared';
  personName?: string; // 个人消费时归属的人名
  payer?: string; // 付款人（谁出的钱）
  source: 'ocr' | 'manual';
}

export interface Task {
  id: string;
  name: string;
  expenses: Expense[];
  personCount: number;
  people: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Currency {
  code: string;
  name: string;
  symbol: string;
}

export interface OCRItem {
  amount: number;
  currency: string;
  description: string;
}

export interface OCRFileResult {
  fileName: string;
  items: OCRItem[];
  rawText: string;
}

export interface OCRResponse {
  success: boolean;
  results: OCRFileResult[];
}

export interface RateResponse {
  success: boolean;
  from: string;
  to: string;
  rate: number;
}

export interface CurrenciesResponse {
  success: boolean;
  currencies: Currency[];
}

export interface NoteFolder {
  name: string;
}

export interface NoteFoldersResponse {
  success: boolean;
  folders: string[];
  account: string;
  error?: string;
}

export interface SyncNoteData {
  title: string;
  folderName?: string;
  expenses: Array<{
    description: string;
    amount: number;
    currency: string;
    amountInCNY: number;
    type: 'personal' | 'shared';
    personName?: string;
    payer?: string;
  }>;
  totalCNY: number;
  personalTotalCNY: number;
  sharedTotalCNY: number;
  personCount: number;
  perPersonCNY: number;
  personBreakdown?: Array<{ name: string; personalAmount: number; sharedAmount: number; totalAmount: number }>;
  settlements?: Array<{ from: string; to: string; amount: number }>;
}

export interface PersonBreakdownItem {
  name: string;
  personalAmount: number; // 该人的个人花费
  sharedAmount: number; // 该人分摊的共用费用 = sharedTotalCNY / personCount
  totalAmount: number; // 该人总花费 = personalAmount + sharedAmount
}

export interface Settlement {
  from: string; // 谁需要转钱
  to: string; // 转给谁
  amount: number; // 转多少钱
}

export interface SummaryData {
  totalCNY: number;
  personalTotalCNY: number;
  sharedTotalCNY: number;
  personCount: number;
  perPersonCNY: number; // 共用人均 = sharedTotalCNY / personCount
  personBreakdown: PersonBreakdownItem[];
  settlements: Settlement[]; // 结算建议
}

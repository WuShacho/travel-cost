import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Expense, Currency, OCRResponse, SummaryData, SyncNoteData, Settlement, Task, NoteFoldersResponse } from '../types';
import { generateId } from '../utils/format';
import { generateNoteText, canUseShareAPI } from '../utils/noteContent';

const STORAGE_KEY = 'travel-cost-tasks';
const LEGACY_STORAGE_KEY = 'travel-cost-data';

interface TasksState {
  tasks: Task[];
  activeTaskId: string | null;
}

// 从 localStorage 读取任务列表（含旧数据迁移）
function loadFromStorage(): TasksState {
  try {
    // 先尝试读取新格式
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const data = JSON.parse(stored);
      const tasks: Task[] = Array.isArray(data.tasks) ? data.tasks : [];
      return {
        tasks,
        activeTaskId: typeof data.activeTaskId === 'string' ? data.activeTaskId : null,
      };
    }

    // 迁移旧格式（单数据集）
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const old = JSON.parse(legacy);
      const count = typeof old.personCount === 'number' ? old.personCount : 2;
      const people = Array.isArray(old.people) ? old.people : [];
      while (people.length < count) people.push('');
      const oldExpenses = Array.isArray(old.expenses) ? old.expenses : [];
      const now = Date.now();
      const migratedTask: Task = {
        id: generateId(),
        name: '我的旅行',
        expenses: oldExpenses,
        personCount: count,
        people,
        createdAt: now,
        updatedAt: now,
      };
      return { tasks: [migratedTask], activeTaskId: null };
    }
  } catch (err) {
    console.error('读取本地数据失败:', err);
  }
  return { tasks: [], activeTaskId: null };
}

export function useTasks() {
  const initial = loadFromStorage();
  const [tasks, setTasks] = useState<Task[]>(initial.tasks);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(initial.activeTaskId);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrMessage, setOcrMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [noteFolders, setNoteFolders] = useState<string[]>([]);
  const [foldersLoading, setFoldersLoading] = useState(false);
  const [foldersError, setFoldersError] = useState<string | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importMessage, setImportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [rateCache, setRateCache] = useState<Map<string, number>>(new Map());

  // 当前激活的任务
  const activeTask = useMemo(
    () => tasks.find((t) => t.id === activeTaskId) ?? null,
    [tasks, activeTaskId]
  );

  // 从激活任务中派生数据
  const expenses = activeTask?.expenses ?? [];
  const personCount = activeTask?.personCount ?? 2;
  const people = activeTask?.people ?? ['', ''];

  // 加载货币列表
  useEffect(() => {
    fetch('/api/rates/currencies')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setCurrencies(data.currencies);
        }
      })
      .catch((err) => console.error('获取货币列表失败:', err));
  }, []);

  // 保存到 localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ tasks, activeTaskId }));
    } catch (err) {
      console.error('保存本地数据失败:', err);
    }
  }, [tasks, activeTaskId]);

  // 获取汇率并换算
  const convertToCNY = useCallback(
    async (amount: number, currency: string): Promise<number> => {
      if (currency === 'CNY' || amount === 0) return amount;

      const cacheKey = `${currency}_CNY`;
      if (rateCache.has(cacheKey)) {
        return amount * rateCache.get(cacheKey)!;
      }

      try {
        const res = await fetch(`/api/rates?from=${currency}&to=CNY`);
        const data = await res.json();
        if (data.success) {
          setRateCache((prev) => {
            const next = new Map(prev);
            next.set(cacheKey, data.rate);
            return next;
          });
          return amount * data.rate;
        }
      } catch (err) {
        console.error('获取汇率失败:', err);
      }
      return amount;
    },
    [rateCache]
  );

  // ===== 任务管理 =====

  // 创建新任务
  const createTask = useCallback((name: string): string => {
    const now = Date.now();
    const newTask: Task = {
      id: generateId(),
      name: name.trim() || '新的旅行',
      expenses: [],
      personCount: 2,
      people: ['', ''],
      createdAt: now,
      updatedAt: now,
    };
    setTasks((prev) => [...prev, newTask]);
    setActiveTaskId(newTask.id);
    return newTask.id;
  }, []);

  // 重命名任务
  const renameTask = useCallback((taskId: string, name: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, name: name.trim() || t.name, updatedAt: Date.now() } : t))
    );
  }, []);

  // 删除任务
  const deleteTask = useCallback((taskId: string) => {
    setTasks((prev) => {
      const next = prev.filter((t) => t.id !== taskId);
      // 如果删除的是当前激活任务，返回列表
      setActiveTaskId((curr) => (curr === taskId ? null : curr));
      return next;
    });
  }, []);

  // 选择任务进入详情
  const selectTask = useCallback((taskId: string) => {
    setActiveTaskId(taskId);
  }, []);

  // 返回任务列表
  const backToList = useCallback(() => {
    setActiveTaskId(null);
  }, []);

  // 更新当前激活任务的工具函数
  const updateActiveTask = useCallback(
    (updater: (task: Task) => Task) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === activeTaskId ? { ...updater(t), updatedAt: Date.now() } : t))
      );
    },
    [activeTaskId]
  );

  // ===== 花费操作（针对当前激活任务） =====

  // 上传图片进行OCR识别
  const uploadImages = useCallback(
    async (files: File[]) => {
      if (!activeTaskId) return;
      setOcrLoading(true);
      setOcrMessage(null);
      try {
        const formData = new FormData();
        for (const file of files) {
          formData.append('images', file);
        }

        const res = await fetch('/api/ocr', {
          method: 'POST',
          body: formData,
        });

        const data: OCRResponse = await res.json();

        if (data.success && data.results) {
          const newExpenses: Expense[] = [];

          for (const result of data.results) {
            for (const item of result.items) {
              const amountInCNY = await convertToCNY(item.amount, item.currency);

              newExpenses.push({
                id: generateId(),
                description: item.description || '',
                amount: item.amount,
                currency: item.currency,
                amountInCNY,
                type: 'shared',
                source: 'ocr',
              });
            }
          }

          if (newExpenses.length > 0) {
            updateActiveTask((task) => ({
              ...task,
              expenses: [...task.expenses, ...newExpenses],
            }));
            setOcrMessage({ type: 'success', text: `成功识别 ${newExpenses.length} 项花费` });
          } else {
            setOcrMessage({ type: 'error', text: '未能从截图中识别出金额，请手动添加或换一张更清晰的截图' });
          }
        } else {
          setOcrMessage({ type: 'error', text: (data as { error?: string }).error || 'OCR识别失败，请重试' });
        }
      } catch (err) {
        console.error('OCR识别失败:', err);
        setOcrMessage({ type: 'error', text: 'OCR识别失败，请重试' });
      } finally {
        setOcrLoading(false);
      }
    },
    [convertToCNY, updateActiveTask, activeTaskId]
  );

  // 手动添加花费
  const addExpense = useCallback(() => {
    if (!activeTaskId) return;
    const newExpense: Expense = {
      id: generateId(),
      description: '',
      amount: 0,
      currency: 'CNY',
      amountInCNY: 0,
      type: 'shared',
      source: 'manual',
    };
    updateActiveTask((task) => ({
      ...task,
      expenses: [...task.expenses, newExpense],
    }));
  }, [updateActiveTask, activeTaskId]);

  // 更新花费项
  const updateExpense = useCallback(
    async (id: string, updates: Partial<Expense>) => {
      if (!activeTaskId) return;
      updateActiveTask((task) => {
        const expenses = task.expenses.map((exp) => {
          if (exp.id !== id) return exp;

          const updated = { ...exp, ...updates };

          if (updates.amount !== undefined || updates.currency !== undefined) {
            const newAmount = updates.amount !== undefined ? updates.amount : exp.amount;
            const newCurrency = updates.currency !== undefined ? updates.currency : exp.currency;
            const cacheKey = `${newCurrency}_CNY`;

            if (newCurrency === 'CNY') {
              updated.amountInCNY = newAmount;
            } else if (rateCache.has(cacheKey)) {
              updated.amountInCNY = newAmount * rateCache.get(cacheKey)!;
            } else {
              convertToCNY(newAmount, newCurrency).then((cny) => {
                setTasks((prev) =>
                  prev.map((t) =>
                    t.id === activeTaskId
                      ? {
                          ...t,
                          expenses: t.expenses.map((e) =>
                            e.id === id ? { ...e, amountInCNY: cny } : e
                          ),
                          updatedAt: Date.now(),
                        }
                      : t
                  )
                );
              });
            }
          }

          return updated;
        });

        return { ...task, expenses };
      });
    },
    [convertToCNY, rateCache, updateActiveTask, activeTaskId]
  );

  // 删除花费项
  const deleteExpense = useCallback(
    (id: string) => {
      if (!activeTaskId) return;
      updateActiveTask((task) => ({
        ...task,
        expenses: task.expenses.filter((exp) => exp.id !== id),
      }));
    },
    [updateActiveTask, activeTaskId]
  );

  // 更新人数
  const setPersonCount = useCallback(
    (count: number) => {
      if (!activeTaskId) return;
      updateActiveTask((task) => {
        const people = [...task.people];
        while (people.length < count) people.push('');
        people.length = count;
        return { ...task, personCount: count, people };
      });
    },
    [updateActiveTask, activeTaskId]
  );

  // 更新某个人的名字
  const setPersonName = useCallback(
    (index: number, name: string) => {
      if (!activeTaskId) return;
      updateActiveTask((task) => {
        const people = [...task.people];
        people[index] = name;
        return { ...task, people };
      });
    },
    [updateActiveTask, activeTaskId]
  );

  // 计算汇总
  const summary: SummaryData = useMemo(() => {
    const personalExpenses = expenses.filter((e) => e.type === 'personal');
    const sharedTotal = expenses
      .filter((e) => e.type === 'shared')
      .reduce((sum, e) => sum + e.amountInCNY, 0);
    const perPersonShared = sharedTotal / Math.max(personCount, 1);

    const personMap = new Map<string, number>();
    for (let i = 0; i < people.length; i++) {
      const name = people[i] || `人员${i + 1}`;
      personMap.set(name, 0);
    }
    for (const e of personalExpenses) {
      const name = e.personName || '未命名';
      personMap.set(name, (personMap.get(name) || 0) + e.amountInCNY);
    }
    const personBreakdown = Array.from(personMap.entries())
      .map(([name, personalAmount]) => ({
        name,
        personalAmount,
        sharedAmount: perPersonShared,
        totalAmount: personalAmount + perPersonShared,
      }))
      .sort((a, b) => b.totalAmount - a.totalAmount);

    // 结算计算
    const allPeople = new Set<string>();
    for (let i = 0; i < people.length; i++) {
      allPeople.add(people[i] || `人员${i + 1}`);
    }
    for (const e of personalExpenses) {
      allPeople.add(e.personName || '未命名');
    }
    for (const e of expenses) {
      if (e.payer) {
        allPeople.add(e.payer);
      }
    }

    const balances = new Map<string, number>();
    for (const name of allPeople) {
      balances.set(name, 0);
    }

    for (const e of expenses) {
      if (e.type === 'shared') {
        const payer = e.payer || '';
        if (payer && balances.has(payer)) {
          balances.set(payer, balances.get(payer)! + e.amountInCNY);
        }
      } else {
        const name = e.personName || '未命名';
        const payer = e.payer;
        if (payer && payer !== name) {
          if (balances.has(payer)) {
            balances.set(payer, balances.get(payer)! + e.amountInCNY);
          }
          if (balances.has(name)) {
            balances.set(name, balances.get(name)! - e.amountInCNY);
          }
        }
      }
    }
    for (const name of allPeople) {
      balances.set(name, balances.get(name)! - perPersonShared);
    }

    const debtors = Array.from(balances.entries())
      .filter(([, bal]) => bal < -0.01)
      .map(([name, bal]) => ({ name, amount: -bal }))
      .sort((a, b) => b.amount - a.amount);

    const creditors = Array.from(balances.entries())
      .filter(([, bal]) => bal > 0.01)
      .map(([name, bal]) => ({ name, amount: bal }))
      .sort((a, b) => b.amount - a.amount);

    const settlements: Settlement[] = [];
    let di = 0, ci = 0;
    while (di < debtors.length && ci < creditors.length) {
      const settleAmount = Math.min(debtors[di].amount, creditors[ci].amount);
      if (settleAmount > 0.01) {
        settlements.push({
          from: debtors[di].name,
          to: creditors[ci].name,
          amount: Math.ceil(settleAmount * 100) / 100,
        });
      }
      debtors[di].amount -= settleAmount;
      creditors[ci].amount -= settleAmount;
      if (debtors[di].amount <= 0.01) di++;
      if (creditors[ci].amount <= 0.01) ci++;
    }

    return {
      totalCNY: expenses.reduce((sum, e) => sum + e.amountInCNY, 0),
      personalTotalCNY: personalExpenses.reduce((sum, e) => sum + e.amountInCNY, 0),
      sharedTotalCNY: sharedTotal,
      personCount,
      perPersonCNY: perPersonShared,
      personBreakdown,
      settlements,
    };
  }, [expenses, personCount, people]);

  // 从备忘录导入花费
  const importFromNotes = useCallback(
    (newExpenses: Expense[]) => {
      if (!activeTaskId) return;
      setImportLoading(true);
      try {
        updateActiveTask((task) => {
          // 从导入的花费中提取人员名称
          const nameSet = new Set<string>();
          for (const e of newExpenses) {
            if (e.payer) nameSet.add(e.payer);
            if (e.personName) nameSet.add(e.personName);
          }

          // 合并已有人员名称（保留非空的）
          const existingNames = task.people.filter((n) => n.trim() !== '');
          const newNames = Array.from(nameSet).filter((n) => !existingNames.includes(n));
          const allNames = [...existingNames, ...newNames];

          // 至少保留 2 个位置
          while (allNames.length < 2) allNames.push('');

          return {
            ...task,
            expenses: [...task.expenses, ...newExpenses],
            people: allNames,
            personCount: Math.max(task.personCount, allNames.length),
          };
        });
        setImportMessage({ type: 'success', text: `成功导入 ${newExpenses.length} 项花费` });
      } catch {
        setImportMessage({ type: 'error', text: '导入失败' });
      } finally {
        setImportLoading(false);
      }
    },
    [updateActiveTask, activeTaskId]
  );

  // 获取备忘录文件夹列表
  const fetchNoteFolders = useCallback(async () => {
    setFoldersLoading(true);
    setFoldersError(null);
    try {
      const res = await fetch('/api/notes/folders');
      const data: NoteFoldersResponse = await res.json();
      if (data.success) {
        setNoteFolders(data.folders);
      } else {
        setFoldersError(data.error || '获取文件夹失败');
        setNoteFolders([]);
      }
    } catch (err) {
      setFoldersError(err instanceof Error ? err.message : '获取文件夹失败');
      setNoteFolders([]);
    } finally {
      setFoldersLoading(false);
    }
  }, []);

  // 同步到备忘录（手机端用 navigator.share，桌面端用服务器）
  const syncToNotes = useCallback(async (folderName?: string) => {
    if (expenses.length === 0 || !activeTask) return;

    // 手机端：使用 navigator.share() 调用 iOS 分享面板
    if (canUseShareAPI()) {
      setSyncLoading(true);
      setSyncMessage(null);
      try {
        const noteText = generateNoteText(expenses, summary, activeTask);
        await navigator.share({
          title: activeTask.name || '旅行花费',
          text: noteText,
        });
        setSyncMessage({ type: 'success', text: '已导出到备忘录' });
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          // 用户取消分享，不显示错误
          setSyncMessage(null);
        } else {
          setSyncMessage({ type: 'error', text: '分享失败' });
        }
      } finally {
        setSyncLoading(false);
      }
      return;
    }

    // 桌面端：通过服务器创建备忘录
    setSyncLoading(true);
    setSyncMessage(null);

    try {
      const noteData: SyncNoteData = {
        title: `${activeTask.name}`,
        folderName,
        expenses: expenses.map((e) => ({
          description: e.description,
          amount: e.amount,
          currency: e.currency,
          amountInCNY: e.amountInCNY,
          type: e.type,
          personName: e.personName,
          payer: e.payer,
        })),
        totalCNY: summary.totalCNY,
        personalTotalCNY: summary.personalTotalCNY,
        sharedTotalCNY: summary.sharedTotalCNY,
        personCount: summary.personCount,
        perPersonCNY: summary.perPersonCNY,
        personBreakdown: summary.personBreakdown,
        settlements: summary.settlements,
      };

      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(noteData),
      });

      const data = await res.json();

      if (data.success) {
        setSyncMessage({ type: 'success', text: data.message || '同步成功' });
      } else {
        setSyncMessage({ type: 'error', text: data.error || '同步失败' });
      }
    } catch (err) {
      setSyncMessage({
        type: 'error',
        text: err instanceof Error ? err.message : '同步失败',
      });
    } finally {
      setSyncLoading(false);
    }
  }, [expenses, summary, activeTask]);

  // 每个任务的概要信息（用于列表展示）
  const taskSummaries = useMemo(() => {
    return tasks.map((task) => ({
      id: task.id,
      name: task.name,
      expenseCount: task.expenses.length,
      totalCNY: task.expenses.reduce((sum, e) => sum + e.amountInCNY, 0),
      personCount: task.personCount,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    }));
  }, [tasks]);

  return {
    tasks,
    taskSummaries,
    activeTask,
    activeTaskId,
    createTask,
    renameTask,
    deleteTask,
    selectTask,
    backToList,
    expenses,
    currencies,
    personCount,
    people,
    ocrLoading,
    ocrMessage,
    syncLoading,
    syncMessage,
    summary,
    setPersonCount,
    setPersonName,
    uploadImages,
    addExpense,
    updateExpense,
    deleteExpense,
    syncToNotes,
    importFromNotes,
    importLoading,
    importMessage,
    noteFolders,
    fetchNoteFolders,
    foldersLoading,
    foldersError,
  };
}

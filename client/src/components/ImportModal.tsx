import { useState, useEffect, useCallback } from 'react';
import { X, FileText, CircleNotch, Tray, FileArrowDown, CheckCircle } from '@phosphor-icons/react';
import type { Expense } from '../types';
import { generateId } from '../utils/format';

interface ImportModalProps {
  onClose: () => void;
  onImport: (expenses: Expense[]) => void;
}

interface NoteListItem {
  id: string;
  title: string;
  modificationDate: string;
}

interface ParsedExpense {
  description: string;
  amount: number;
  currency: string;
  amountInCNY: number;
  type: 'personal' | 'shared';
  personName?: string;
  payer?: string;
}

export default function ImportModal({ onClose, onImport }: ImportModalProps) {
  const [notes, setNotes] = useState<NoteListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNotes = useCallback(() => {
    setLoading(true);
    setError(null);
    fetch('/api/notes')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setNotes(data.notes || []);
        } else {
          setError(data.error || '获取备忘录列表失败');
        }
      })
      .catch((err) => {
        console.error('获取备忘录列表失败:', err);
        setError('获取备忘录列表失败');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const handleImport = useCallback(async () => {
    if (!selectedId) return;
    setImporting(true);
    setError(null);

    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(selectedId)}`);
      const data = await res.json();

      if (data.success && data.expenses) {
        const expenses: Expense[] = (data.expenses as ParsedExpense[]).map((e) => ({
          id: generateId(),
          description: e.description,
          amount: e.amount,
          currency: e.currency,
          amountInCNY: e.amountInCNY,
          type: e.type,
          personName: e.personName,
          payer: e.payer,
          source: 'manual' as const,
        }));

        if (expenses.length > 0) {
          onImport(expenses);
        } else {
          setError('该备忘录中没有找到花费数据');
        }
      } else {
        setError(data.error || '导入失败');
      }
    } catch (err) {
      console.error('导入备忘录失败:', err);
      setError('导入备忘录失败');
    } finally {
      setImporting(false);
    }
  }, [selectedId, onImport]);

  const selectedNote = notes.find((n) => n.id === selectedId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
      onClick={() => {
        if (!importing) onClose();
      }}
    >
      <div
        className="glass-card rounded-2xl soft-shadow-lg max-w-lg w-full max-h-[80vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#E5E7EB]">
          <div>
            <h2 className="font-serif text-xl font-bold text-ink">从备忘录导入</h2>
            <p className="text-xs text-inkSoft mt-0.5">选择要导入的备忘录</p>
          </div>
          <button
            onClick={() => {
              if (!importing) onClose();
            }}
            disabled={importing}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-inkSoft hover:bg-surface transition-colors disabled:opacity-50"
          >
            <X size={20} weight="bold" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-12">
              <CircleNotch size={40} weight="duotone" className="text-ink animate-spin" />
              <p className="text-sm text-inkSoft">正在获取备忘录列表...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-sm text-danger mb-4">{error}</p>
              <button
                onClick={fetchNotes}
                className="px-4 py-2 text-sm text-accentDark hover:bg-accent/10 rounded-lg transition-colors"
              >
                重试
              </button>
            </div>
          ) : notes.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-3 rounded-2xl glass-card flex items-center justify-center">
                <Tray size={32} weight="duotone" className="text-inkSoft/50" />
              </div>
              <p className="font-serif text-base text-inkSoft">没有找到备忘录</p>
              <p className="text-sm text-inkSoft/60 mt-1">
                先同步一次数据到备忘录，之后就可以从这里导入了
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {notes.map((note) => (
                <button
                  key={note.id}
                  onClick={() => setSelectedId(note.id)}
                  disabled={importing}
                  className={`w-full text-left p-4 rounded-xl border transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                    selectedId === note.id
                      ? 'bg-black/5 border-[#1F2937]/30'
                      : 'bg-[#F9FAFB] border-[#E5E7EB] hover:border-[#9CA3AF] hover:bg-black/5'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${selectedId === note.id ? 'bg-black/10' : 'bg-black/5'}`}>
                      <FileText size={20} weight="duotone" className="text-ink" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-serif font-semibold text-ink text-sm truncate">
                        {note.title}
                      </p>
                      <p className="text-xs text-inkSoft mt-0.5">
                        修改时间：{note.modificationDate}
                      </p>
                    </div>
                    {selectedId === note.id && (
                      <CheckCircle size={20} weight="duotone" className="text-ink flex-shrink-0" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {error && !loading && notes.length > 0 && (
          <div className="px-6 pb-3">
            <div className="w-full px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2 bg-danger/10 text-danger border border-danger/20">
              {error}
            </div>
          </div>
        )}
        <div className="p-6 pt-3 border-t border-[#E5E7EB]">
          <button
            onClick={handleImport}
            disabled={!selectedId || importing || loading}
            className={`
              w-full py-3 rounded-xl font-serif font-bold text-white text-base
              flex items-center justify-center gap-2
              transition-all duration-300
              ${!selectedId || importing || loading
                ? 'bg-[#F3F4F6] text-inkSoft cursor-not-allowed border border-[#E5E7EB]'
                : 'btn-amber'
              }
            `}
          >
            {importing ? (
              <>
                <CircleNotch size={18} weight="duotone" className="animate-spin" />
                <span className="font-sans">正在导入...</span>
              </>
            ) : (
              <>
                <FileArrowDown size={18} weight="duotone" />
                导入{selectedNote ? `「${selectedNote.title}」` : ''}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

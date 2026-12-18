import { useState, useEffect } from 'react';
import { X, FolderSimple, CircleNotch, CloudArrowUp, CheckCircle } from '@phosphor-icons/react';

interface SyncModalProps {
  onClose: () => void;
  onSync: (folderName?: string) => void;
  folders: string[];
  foldersLoading: boolean;
  foldersError: string | null;
  onRetryFetch: () => void;
  syncLoading: boolean;
  syncMessage: { type: 'success' | 'error'; text: string } | null;
}

export default function SyncModal({
  onClose,
  onSync,
  folders,
  foldersLoading,
  foldersError,
  onRetryFetch,
  syncLoading,
  syncMessage,
}: SyncModalProps) {
  // null = 根目录（默认）；否则为选中的文件夹名
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);

  // 首次加载时获取文件夹列表
  useEffect(() => {
    if (folders.length === 0 && !foldersError) {
      onRetryFetch();
    }
  }, []);

  // 同步成功后自动关闭
  useEffect(() => {
    if (syncMessage?.type === 'success') {
      const timer = setTimeout(() => onClose(), 1500);
      return () => clearTimeout(timer);
    }
  }, [syncMessage, onClose]);

  const handleSync = () => {
    onSync(selectedFolder ?? undefined);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
      onClick={() => {
        if (!syncLoading) onClose();
      }}
    >
      <div
        className="glass-card rounded-2xl soft-shadow-lg max-w-lg w-full max-h-[80vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#E5E7EB]">
          <div>
            <h2 className="font-serif text-xl font-bold text-ink">同步到备忘录</h2>
            <p className="text-xs text-inkSoft mt-0.5">选择目标文件夹</p>
          </div>
          <button
            onClick={() => {
              if (!syncLoading) onClose();
            }}
            disabled={syncLoading}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-inkSoft hover:bg-surface transition-colors disabled:opacity-50"
          >
            <X size={20} weight="bold" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {foldersLoading ? (
            <div className="flex flex-col items-center gap-3 py-12">
              <CircleNotch size={40} weight="duotone" className="text-ink animate-spin" />
              <p className="text-sm text-inkSoft">正在获取备忘录文件夹...</p>
            </div>
          ) : foldersError ? (
            <div className="text-center py-12">
              <p className="text-sm text-danger mb-4">{foldersError}</p>
              <button
                onClick={onRetryFetch}
                className="px-4 py-2 text-sm text-accentDark hover:bg-accent/10 rounded-lg transition-colors"
              >
                重试
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {/* 默认（根目录）选项 */}
              <button
                onClick={() => setSelectedFolder(null)}
                disabled={syncLoading}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                  selectedFolder === null
                    ? 'bg-black/5 border-[#1F2937]/30'
                    : 'bg-[#F9FAFB] border-[#E5E7EB] hover:border-[#9CA3AF] hover:bg-black/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${selectedFolder === null ? 'bg-black/10' : 'bg-black/5'}`}>
                    <CloudArrowUp size={20} weight="duotone" className="text-ink" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif font-semibold text-ink text-sm">
                      默认（根目录）
                    </p>
                    <p className="text-xs text-inkSoft mt-0.5">
                      直接在备忘录根目录创建
                    </p>
                  </div>
                  {selectedFolder === null && (
                    <CheckCircle size={20} weight="duotone" className="text-ink flex-shrink-0" />
                  )}
                </div>
              </button>

              {/* 文件夹列表 */}
              {folders.map((folder) => (
                <button
                  key={folder}
                  onClick={() => setSelectedFolder(folder)}
                  disabled={syncLoading}
                  className={`w-full text-left p-4 rounded-xl border transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                    selectedFolder === folder
                      ? 'bg-black/5 border-[#1F2937]/30'
                      : 'bg-[#F9FAFB] border-[#E5E7EB] hover:border-[#9CA3AF] hover:bg-black/5'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${selectedFolder === folder ? 'bg-black/10' : 'bg-black/5'}`}>
                      <FolderSimple size={20} weight="duotone" className="text-ink" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-serif font-semibold text-ink text-sm truncate">
                        {folder}
                      </p>
                    </div>
                    {selectedFolder === folder && (
                      <CheckCircle size={20} weight="duotone" className="text-ink flex-shrink-0" />
                    )}
                  </div>
                </button>
              ))}

              {folders.length === 0 && (
                <p className="text-center text-sm text-inkSoft py-8">
                  没有找到文件夹，将直接在根目录创建
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {syncMessage && (
          <div className="px-6 pb-3">
            <div
              className={`w-full px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2 ${
                syncMessage.type === 'success'
                  ? 'bg-success/10 text-success border border-success/20'
                  : 'bg-danger/10 text-danger border border-danger/20'
              }`}
            >
              {syncMessage.type === 'success' ? (
                <CheckCircle size={20} weight="duotone" className="flex-shrink-0" />
              ) : null}
              {syncMessage.text}
            </div>
          </div>
        )}

        <div className="p-6 pt-3 border-t border-[#E5E7EB]">
          <button
            onClick={handleSync}
            disabled={syncLoading || foldersLoading || !!foldersError}
            className={`
              w-full py-3 rounded-xl font-serif font-bold text-white text-base
              flex items-center justify-center gap-2
              transition-all duration-300
              ${syncLoading || foldersLoading || foldersError
                ? 'bg-[#F3F4F6] text-inkSoft cursor-not-allowed border border-[#E5E7EB]'
                : 'btn-amber'
              }
            `}
          >
            {syncLoading ? (
              <>
                <CircleNotch size={18} weight="duotone" className="animate-spin" />
                <span className="font-sans">正在同步...</span>
              </>
            ) : (
              <>
                <CloudArrowUp size={18} weight="duotone" />
                同步到 {selectedFolder ?? '根目录'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

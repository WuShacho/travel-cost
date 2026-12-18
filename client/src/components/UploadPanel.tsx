import { useState, useRef, useCallback, useEffect } from 'react';
import { Scan, CircleNotch } from '@phosphor-icons/react';

interface UploadPanelProps {
  onUpload: (files: File[]) => void;
  loading: boolean;
}

export default function UploadPanel({ onUpload, loading }: UploadPanelProps) {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const onUploadRef = useRef(onUpload);
  const loadingRef = useRef(loading);
  onUploadRef.current = onUpload;
  loadingRef.current = loading;

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (loading) return;

      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith('image/')
      );
      if (files.length > 0) {
        onUpload(files);
      }
    },
    [onUpload, loading]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        onUpload(Array.from(e.target.files));
        e.target.value = '';
      }
    },
    [onUpload]
  );

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (loadingRef.current) return;

      const items = e.clipboardData?.items;
      if (!items) return;

      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const namedFile = new File([file], `paste_${Date.now()}.png`, {
              type: file.type,
            });
            files.push(namedFile);
          }
        }
      }

      if (files.length > 0) {
        e.preventDefault();
        onUploadRef.current(files);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  return (
    <div
      className={`relative rounded-2xl p-8 text-center transition-all duration-300 glass-card ${
        dragActive
          ? 'border-2 border-dashed border-accent bg-accent/10'
          : 'border-2 border-dashed border-[#E5E7EB] hover:border-[#9CA3AF]'
      }`}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={handleChange}
        className="hidden"
        disabled={loading}
      />

      {loading ? (
        <div className="flex flex-col items-center gap-3 py-4">
          <CircleNotch size={40} weight="duotone" className="text-inkSoft animate-spin" />
          <p className="font-serif text-base text-ink font-semibold mt-3">正在识别...</p>
          <p className="text-sm text-inkSoft">首次识别需要下载语言包，请稍候</p>
        </div>
      ) : (
        <button
          onClick={() => inputRef.current?.click()}
          className="flex flex-col items-center gap-4 py-4 w-full cursor-pointer"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#F3F4F6] flex items-center justify-center border border-[#E5E7EB]">
            <Scan size={28} weight="duotone" className="text-accentDark" />
          </div>
          <div>
            <p className="font-serif text-base font-semibold text-ink">
              点击上传、拖拽或粘贴截图到这里
            </p>
            <p className="text-xs text-inkSoft mt-1.5">
              支持多张图片，可按 Cmd+V 粘贴截图，系统将自动识别金额信息
            </p>
          </div>
        </button>
      )}
    </div>
  );
}

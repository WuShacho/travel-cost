import { CloudArrowUp, CircleNotch, CheckCircle, Warning } from '@phosphor-icons/react';
import { canUseShareAPI } from '../utils/noteContent';

interface SyncButtonProps {
  onClick: () => void;
  loading: boolean;
  disabled: boolean;
  message: { type: 'success' | 'error'; text: string } | null;
}

export default function SyncButton({
  onClick,
  loading,
  disabled,
  message,
}: SyncButtonProps) {
  const isMobile = canUseShareAPI();
  return (
    <div className="flex flex-col gap-3">
      <button
        onClick={onClick}
        disabled={disabled || loading}
        className={`
          w-full py-4 rounded-2xl font-serif font-bold text-lg
          flex items-center justify-center gap-2
          transition-all duration-300
          ${disabled || loading
            ? 'bg-[#F3F4F6] text-inkSoft cursor-not-allowed border border-[#E5E7EB]'
            : 'btn-amber text-white'
          }
        `}
      >
        {loading ? (
          <>
            <CircleNotch size={20} weight="duotone" className="animate-spin" />
            <span className="font-sans">正在导出...</span>
          </>
        ) : (
          <>
            <CloudArrowUp size={20} weight="duotone" />
            {isMobile ? '导出到备忘录' : '同步到 Mac 备忘录'}
          </>
        )}
      </button>

      {message && (
        <div
          className={`w-full px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-success/10 text-success border border-success/20'
              : 'bg-danger/10 text-danger border border-danger/20'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle size={20} weight="duotone" className="flex-shrink-0" />
          ) : (
            <Warning size={20} weight="duotone" className="flex-shrink-0" />
          )}
          {message.text}
        </div>
      )}
    </div>
  );
}

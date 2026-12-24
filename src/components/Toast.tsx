import {X} from 'lucide-react';
import {useEffect} from 'react';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'neutral' | 'error' | 'success';
}

interface ToastProps {
  toast: ToastMessage | null;
  onClose: () => void;
}

export function Toast({toast, onClose}: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onClose, 4200);
    return () => window.clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const surface =
    toast.tone === 'error'
      ? 'bg-[#B3101F] text-white'
      : toast.tone === 'success'
        ? 'bg-[#3B1F3F] text-white'
        : 'bg-[#17141A] text-white';

  return (
    <div
      className="fixed bottom-6 right-6 left-6 sm:left-auto z-50 sm:max-w-sm shadow-lg transition-all duration-200"
      role="status"
      aria-live="polite"
    >
      <div className={`px-5 py-3.5 flex items-center justify-between gap-4 ${surface}`}>
        <p className="text-[15px] leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onClose}
          className="text-white/80 hover:text-white shrink-0 cursor-pointer"
          aria-label="Tutup pemberitahuan"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

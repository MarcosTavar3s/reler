import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ToastNotification() {
  const { toast, closeToast } = useApp();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      closeToast();
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-brand-500 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />,
    info: <Info className="w-5 h-5 text-brand-500 shrink-0" />,
  };

  const borders = {
    success: 'border-brand-200 bg-white shadow-brand-100',
    error: 'border-rose-200 bg-white shadow-rose-100',
    info: 'border-brand-200 bg-white shadow-brand-100',
  };

  return (
    <div className="toast-notification fixed left-4 right-4 bottom-24 sm:left-auto sm:right-6 z-50 sm:max-w-md animate-bounce-in">
      <div className={`flex items-start gap-3 p-4 rounded-xl border shadow-xl ${borders[toast.type || 'info']}`}>
        {icons[toast.type || 'info']}
        <div className="flex-1 text-sm font-medium text-slate-800 pr-2">
          {toast.message}
        </div>
        <button
          onClick={closeToast}
          className="text-slate-400 hover:text-slate-600 transition-colors p-1"
          aria-label="Fechar notificação"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

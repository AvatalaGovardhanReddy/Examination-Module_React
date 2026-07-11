import { createContext, useCallback, useContext, useRef, useState } from 'react';

// React port of core.js's showToast/showSuccessToast — a single toast node
// whose visibility/content is driven by state instead of imperative
// DOM/className toggling, same 2600ms auto-hide timer.
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null); // { message, variant: 'info' | 'success' }
  const timerRef = useRef(null);

  const show = useCallback((message, variant) => {
    setToast({ message, variant });
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const showToast = useCallback(
    (label, isDemo) => {
      show(`${label}${isDemo ? " — this action isn't wired up in the demo yet." : ''}`, 'info');
    },
    [show],
  );

  const showSuccessToast = useCallback((msg) => show(msg, 'success'), [show]);

  return (
    <ToastContext.Provider value={{ showToast, showSuccessToast }}>
      {children}
      <div className={`demo-toast${toast ? ' show' : ''}`}>
        {toast && (
          <>
            <i className={`fas ${toast.variant === 'success' ? 'fa-check-circle' : 'fa-info-circle'}`} style={toast.variant === 'success' ? { color: '#34d399' } : undefined} />{' '}
            {toast.message}
          </>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}

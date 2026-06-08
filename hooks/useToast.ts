import { useState, useCallback } from 'react';

interface Toast { msg: string; ok: boolean; }

export function useToast() {
  const [toast, setToast] = useState<Toast | null>(null);

  const showToast = useCallback((msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  }, []);

  return { toast, showToast };
}

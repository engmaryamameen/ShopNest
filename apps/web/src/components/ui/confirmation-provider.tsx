'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ConfirmationDialog } from './confirmation-dialog';

export interface ConfirmationOptions {
  title: string;
  description: string;
  subject?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'default';
}
type Confirm = (options: ConfirmationOptions) => Promise<boolean>;
const ConfirmationContext = createContext<Confirm | null>(null);

export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmationOptions | null>(null);
  const resolve = useRef<((accepted: boolean) => void) | null>(null);
  const confirm = useCallback<Confirm>(
    (next) =>
      new Promise((settle) => {
        // Concurrent actions cannot replace an unanswered decision or approve it implicitly.
        if (resolve.current) {
          settle(false);
          return;
        }
        resolve.current = settle;
        setOptions(next);
      }),
    [],
  );
  const decide = useCallback((accepted: boolean) => {
    const settle = resolve.current;
    resolve.current = null;
    setOptions(null);
    settle?.(accepted);
  }, []);
  useEffect(
    () => () => {
      resolve.current?.(false);
      resolve.current = null;
    },
    [],
  );
  return (
    <ConfirmationContext.Provider value={confirm}>
      {children}
      {options && <ConfirmationDialog options={options} onDecision={decide} />}
    </ConfirmationContext.Provider>
  );
}

export function useConfirmation(): Confirm {
  const confirm = useContext(ConfirmationContext);
  if (!confirm) throw new Error('useConfirmation must be used within ConfirmationProvider');
  return confirm;
}

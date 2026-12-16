import { useState } from 'react';

/** What a button's onPress may return: a Promise keeps the button in its loading state until it settles. */
export type PressHandler = () => void | Promise<unknown>;

/**
 * Loading state for a button: `loading` from the caller, or set while a Promise from `onPress` is
 * pending. Presses are ignored while busy, so an async action can't run twice.
 */
export function usePending(onPress: PressHandler, loading = false): [busy: boolean, press: () => void] {
  const [pending, setPending] = useState(false);
  const busy = loading || pending;
  const press = () => {
    if (busy) return;
    const r = onPress();
    if (r && typeof (r as Promise<unknown>).then === 'function') {
      setPending(true);
      (r as Promise<unknown>).catch(() => {}).finally(() => setPending(false));
    }
  };
  return [busy, press];
}

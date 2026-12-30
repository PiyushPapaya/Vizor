import { useCallback, useRef, useState } from 'react';

const LIMIT = 60;
const MERGE_WITHIN = 900;

/**
 * Undoable state. Quick changes of the same kind (typing, dragging a slider)
 * count as one step.
 */
export function useHistory<T>(initial: () => T) {
  const [state, setState] = useState(() => ({ past: [] as T[], present: initial(), future: [] as T[] }));
  const last = useRef({ kind: '', at: 0 });

  const set = useCallback((next: T | ((current: T) => T), kind = '') => {
    const now = Date.now();
    const merge = kind !== '' && last.current.kind === kind && now - last.current.at < MERGE_WITHIN;
    last.current = { kind, at: now };
    setState(({ past, present, future }) => {
      const value = typeof next === 'function' ? (next as (current: T) => T)(present) : next;
      if (value === present) return { past, present, future };
      return { past: merge && past.length > 0 ? past : [...past, present].slice(-LIMIT), present: value, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    last.current = { kind: '', at: 0 };
    setState(s => (s.past.length === 0 ? s : {
      past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future],
    }));
  }, []);

  const redo = useCallback(() => {
    last.current = { kind: '', at: 0 };
    setState(s => (s.future.length === 0 ? s : {
      past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1),
    }));
  }, []);

  return { value: state.present, set, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}

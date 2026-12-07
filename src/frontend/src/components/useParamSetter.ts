import { useSearchParams } from 'react-router-dom';

/** Returns a setter that sets (or removes, when empty) one URL search param, replacing history. */
export function useParamSetter() {
  const [, setParams] = useSearchParams();
  return (name: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true }
    );
}

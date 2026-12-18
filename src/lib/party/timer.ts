import { useEffect, useRef, useState } from "react";

/** Counts down `seconds` while `run` is true; restarts whenever `key` changes. */
export function useCountdown(seconds: number, run: boolean, onEnd: () => void, key: string | number = 0) {
  const [left, setLeft] = useState(seconds);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    setLeft(seconds);
    if (!run) return;
    const t0 = Date.now();
    const id = setInterval(() => {
      const r = seconds - (Date.now() - t0) / 1000;
      setLeft(Math.max(0, r));
      if (r <= 0) {
        clearInterval(id);
        end.current();
      }
    }, 200);
    return () => clearInterval(id);
  }, [seconds, run, key]);
  return left;
}

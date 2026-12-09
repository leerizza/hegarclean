/**
 * Step durations for admin requests, written to the server log (Vercel logs,
 * visible only to the project team). Only the flow name, step names, outcome
 * and milliseconds are logged: never e-mail, password, cookie, token, user id
 * or customer data.
 *
 * Log line: [timing] {"flow":"signin","outcome":"ok","auth_ms":180,"staff_ms":12,"total_ms":195}
 */
export interface Timer {
  /** Run `fn` and record its duration under `step` (repeated steps add up). */
  step<T>(step: string, fn: () => Promise<T>): Promise<T>;
  /** Write one log line (only the first call logs) and return what was logged. */
  done(outcome: string): Record<string, number | string>;
}

export function createTimer(flow: string, now: () => number = () => performance.now(), log: (line: string) => void = console.info): Timer {
  const start = now();
  const steps: Record<string, number> = {};
  let finished = false;
  return {
    async step(name, fn) {
      const t = now();
      try {
        return await fn();
      } finally {
        steps[`${name}_ms`] = Math.round((steps[`${name}_ms`] ?? 0) + now() - t);
      }
    },
    done(outcome) {
      const entry = { flow, outcome, ...steps, total_ms: Math.round(now() - start) };
      if (!finished) log(`[timing] ${JSON.stringify(entry)}`);
      finished = true;
      return entry;
    },
  };
}

import { Context } from 'hono';

/**
 * Runs work after the response without blocking it. Workers may cancel
 * un-awaited promises once the response is returned, so the promise is handed
 * to waitUntil. Failures are logged and never reach the caller.
 */
export const runInBackground = (c: Context<any>, work: Promise<unknown>): void => {
  const safe = work.catch((err) => console.error('Background task failed:', err));
  try {
    c.executionCtx.waitUntil(safe);
  } catch {
    // No ExecutionContext outside the Workers runtime (e.g. unit tests).
  }
};

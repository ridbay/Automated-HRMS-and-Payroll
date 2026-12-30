import { describe, it, expect, vi } from 'vitest';
import { runInBackground } from '../../src/utils/background';

describe('runInBackground', () => {
  it('hands the work to waitUntil and swallows its failure', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const waitUntil = vi.fn();
    runInBackground({ executionCtx: { waitUntil } } as any, Promise.reject(new Error('boom')));
    await expect(waitUntil.mock.calls[0][0]).resolves.toBeUndefined();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('does not throw without an execution context', () => {
    expect(() => runInBackground({} as any, Promise.resolve())).not.toThrow();
  });
});

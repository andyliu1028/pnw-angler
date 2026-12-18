import { randomUUID } from 'node:crypto';
import { closeSync, fsyncSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function createFishIdBudget(directory: string) {
  const file = join(directory, 'remaining-attempts');

  function remaining() {
    try {
      const value = readFileSync(file, 'utf8').trim();
      return /^(?:[1-9][0-9]?|100)$/.test(value) ? Number(value) : 0;
    } catch {
      return 0;
    }
  }

  return {
    hasAttempts: () => remaining() > 0,
    reserve() {
      // A single service process owns the state directory. Synchronous update
      // prevents concurrent requests in that process from spending one credit twice.
      const balance = remaining();
      if (!balance) return false;
      const candidate = join(directory, '.remaining-attempts-' + randomUUID());
      try {
        const data = openSync(candidate, 'wx', 0o600);
        try {
          writeFileSync(data, String(balance - 1) + '\n');
          fsyncSync(data);
        } finally {
          closeSync(data);
        }
        renameSync(candidate, file);
        const parent = openSync(directory, 'r');
        try {
          fsyncSync(parent);
        } finally {
          closeSync(parent);
        }
        return true;
      } catch {
        return false;
      } finally {
        try { unlinkSync(candidate); } catch { /* The replacement may have consumed this path. */ }
      }
    },
  };
}

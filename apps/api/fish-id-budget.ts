import { randomUUID } from 'node:crypto';
import { closeSync, fsyncSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function createFishIdBudget(directory: string, slot: 1 | 2 | 3 = 1) {
  const name = slot === 1 ? 'remaining-attempts' : 'remaining-attempts-' + slot;
  const file = join(directory, name);
  let blocked = false;

  function readBalance() {
    const value = readFileSync(file, 'utf8').trim();
    return /^(?:[1-9][0-9]?|100)$/.test(value) ? Number(value) : 0;
  }

  function remaining() {
    try {
      return readBalance();
    } catch {
      return 0;
    }
  }

  function writeBalance(balance: number) {
    const candidate = join(directory, '.' + name + '-' + randomUUID());
    try {
      const data = openSync(candidate, 'wx', 0o600);
      try {
        writeFileSync(data, String(balance) + '\n');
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
  }

  return {
    hasAttempts: () => !blocked && remaining() > 0,
    reserve() {
      // A single service process synchronously reserves attempts for each slot.
      const balance = remaining();
      return !blocked && balance > 0 && writeBalance(balance - 1);
    },
    exhaust() {
      try {
        if (readBalance() === 0 || writeBalance(0)) return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return true;
      }
      // Stop using this account if its provider decline could not be persisted.
      blocked = true;
      return false;
    },
  };
}

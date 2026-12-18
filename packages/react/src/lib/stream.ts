/**
 * Streaming helpers. Tool-call arguments arrive as partial JSON, parsed in key
 * order. A field is only *final* once a later key exists after it, or the
 * stream has ended. We never show a number before it is final, so values
 * don't jitter through partial tokens (8 → 83 → 83.4).
 */

/** True when some key after `key` already exists in `obj`, i.e. `key` is complete. */
export function hasLaterKey(obj: object | undefined, key: string): boolean {
  if (!obj) return false;
  const keys = Object.keys(obj);
  const i = keys.indexOf(key);
  return i >= 0 && i < keys.length - 1;
}

/** Whether the item at `index` of a streaming array is complete. */
export function itemFinal(index: number, length: number, arrayDone: boolean): boolean {
  return index < length - 1 || arrayDone;
}

export function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function str(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

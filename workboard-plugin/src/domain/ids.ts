/**
 * WorkBoard — Stable ID generation
 * 
 * Uses a simple nanoid-like implementation to avoid adding a dependency.
 * Produces URL-safe, unique identifiers.
 */

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LENGTH = 16;

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    // Fallback: Math.random (less secure, but sufficient for local IDs)
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytes;
}

/**
 * Generate a stable, unique ID (16 chars, URL-safe).
 */
export function generateId(): string {
  const bytes = randomBytes(LENGTH);
  let id = '';
  for (let i = 0; i < LENGTH; i++) {
    id += ALPHABET[bytes[i]! % ALPHABET.length];
  }
  return id;
}

/**
 * Validate that a string looks like a valid WorkBoard ID.
 */
export function isValidId(id: unknown): id is string {
  if (typeof id !== 'string') return false;
  if (id.length !== LENGTH) return false;
  for (let i = 0; i < id.length; i++) {
    if (!ALPHABET.includes(id[i]!)) return false;
  }
  return true;
}

/**
 * Generate a timestamp-based ID (for ordering-sensitive scenarios).
 * First 8 chars: timestamp base-62, last 8 chars: random.
 */
export function generateTimestampId(): string {
  const ts = Date.now().toString(36);
  const rand = randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 8; i++) {
    suffix += ALPHABET[rand[i]! % ALPHABET.length];
  }
  return ts.slice(-8) + suffix;
}
/**
 * Component ids: opaque, stable, random (docs/DECISIONS.md, D4). Display names are separate,
 * so renaming never breaks references.
 */
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'
const LENGTH = 10

export type IdGenerator = () => string

/** Web Crypto exists in every runtime we target; typed locally to keep core free of DOM/Node types. */
declare const crypto: { getRandomValues<T extends Uint8Array>(array: T): T }

/** Cryptographically random id like `c_k3x9w2m7qa`. Works in browsers, Node and workers. */
export const randomComponentId: IdGenerator = () => {
  const bytes = new Uint8Array(LENGTH)
  crypto.getRandomValues(bytes)
  let out = 'c_'
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length]
  return out
}

/** Deterministic ids for tests and fixtures: c_test000001, c_test000002, ... */
export function sequentialIds(prefix = 'test'): IdGenerator {
  let n = 0
  return () => {
    n += 1
    return `c_${prefix}${String(n).padStart(6, '0')}`
  }
}

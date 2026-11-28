// CCN Casual Games Kit · xorshift32 (Marsaglia, 2003)
// The same generator is in ff_gameskernel.nb (xorshift32); both give bit-for-bit the same sequence.
// For games only: never for keys or anything secret.
// © Computational Classnotes · CC BY-NC-SA 4.0

/** One step of xorshift32 on an unsigned 32-bit integer (never 0). */
export function xorshift32(x) {
  x ^= x << 13; x >>>= 0;
  x ^= x >>> 17;
  x ^= x << 5;  x >>>= 0;
  return x;
}

/** A stream of numbers from a seed, 1 to 2^32 - 1. */
export class Rng {
  /** @param {number} seed  a whole number from 1 to 4294967295 */
  constructor(seed) {
    if (!Number.isInteger(seed) || seed < 1 || seed > 0xffffffff) throw new Error('seed must be 1 to 2^32 - 1');
    this.state = seed >>> 0;
  }
  /** The next number, 1 to 2^32 - 1. */
  next() {
    this.state = xorshift32(this.state);
    return this.state;
  }
  /** A whole number from 0 to n - 1 (by remainder; the bias is below one part in 10^8 for small n). */
  below(n) {
    return this.next() % n;
  }
}

/** A fresh seed for free play, from the device's secure random source. */
export function freshSeed() {
  const a = new Uint32Array(1);
  do { crypto.getRandomValues(a); } while (a[0] === 0);
  return a[0];
}

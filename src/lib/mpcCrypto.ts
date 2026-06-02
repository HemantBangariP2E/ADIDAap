/** MPC 2-of-2 signing helpers (matches kalp-embedded-wallet-fe). */

const CURVE_ORDER = BigInt(
  '0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141',
)

export function mod(a: bigint, b: bigint = CURVE_ORDER): bigint {
  return ((a % b) + b) % b
}

export function fromHex(hex: string | undefined | null): bigint {
  if (hex == null || typeof hex !== 'string') {
    throw new Error('Expected hex string')
  }
  let h = hex.trim()
  if (h.startsWith('0x')) h = h.slice(2)
  return BigInt(`0x${h}`)
}

/** Fixed-width hex (32 bytes) for signatures. */
export function toHex(value: bigint, bytes = 32): string {
  let hex = value.toString(16)
  while (hex.length < bytes * 2) hex = `0${hex}`
  return `0x${hex}`
}

/** Minimal hex for JSON-RPC quantities (no leading zero digits after 0x). */
export function toMinimalHex(value: bigint): string {
  if (value === 0n) return '0x0'
  return `0x${value.toString(16)}`
}

export function generateSecureRandom(): bigint {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  let result = 0n
  for (const byte of bytes) {
    result = (result << 8n) + BigInt(byte)
  }
  return mod(result)
}

export function modInverse(a: bigint, m: bigint = CURVE_ORDER): bigint {
  let oldR = mod(a, m)
  let r = m
  let oldS = 1n
  let s = 0n

  while (r !== 0n) {
    const quotient = oldR / r
    ;[oldR, r] = [r, oldR - quotient * r]
    ;[oldS, s] = [s, oldS - quotient * s]
  }

  if (oldR !== 1n) throw new Error('Modular inverse does not exist')
  return mod(oldS, m)
}

export function lagrangeCoefficient(i: number, indices: number[]): bigint {
  let lambda = 1n
  const iBig = BigInt(i)

  for (const j of indices) {
    if (j !== i) {
      const jBig = BigInt(j)
      const numerator = jBig
      const denominator = mod(jBig - iBig)
      lambda = mod(lambda * numerator * modInverse(denominator))
    }
  }

  return lambda
}

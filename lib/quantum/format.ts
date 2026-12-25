import type { Complex, Vec3 } from './statevector'

const MINUS = '−'

export const degToRad = (deg: number) => (deg * Math.PI) / 180
export const radToDeg = (rad: number) => (rad * 180) / Math.PI

function fixed(value: number, digits: number): string {
  const clean = Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value
  return clean.toFixed(digits).replace('-', MINUS)
}

export function formatComplex(z: Complex, digits = 3): string {
  const re = Math.abs(z.re) < 0.0005 ? 0 : z.re
  const im = Math.abs(z.im) < 0.0005 ? 0 : z.im
  if (im === 0) return fixed(re, digits)
  const imaginary = `${Math.abs(im).toFixed(digits)}i`
  if (re === 0) return `${im < 0 ? MINUS : ''}${imaginary}`
  return `${fixed(re, digits)} ${im < 0 ? MINUS : '+'} ${imaginary}`
}

export function formatVec(v: Vec3, digits = 3): string {
  const clean = (n: number) => (Math.abs(n) < 0.0005 ? 0 : n)
  return `(${fixed(clean(v.x), digits)}, ${fixed(clean(v.y), digits)}, ${fixed(clean(v.z), digits)})`
}

export function blochDistance(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}

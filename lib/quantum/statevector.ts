export interface Complex {
  re: number
  im: number
}

export interface Vec3 {
  x: number
  y: number
  z: number
}

export const complex = (re: number, im = 0): Complex => ({ re, im })

export const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im })
export const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
})
export const cScale = (a: Complex, s: number): Complex => ({ re: a.re * s, im: a.im * s })
export const cConj = (a: Complex): Complex => ({ re: a.re, im: -a.im })
export const cAbs2 = (a: Complex): number => a.re * a.re + a.im * a.im
export const cExp = (phase: number): Complex => ({ re: Math.cos(phase), im: Math.sin(phase) })

/** Row-major 2x2 matrix: [m00, m01, m10, m11] */
export type Matrix2 = [Complex, Complex, Complex, Complex]

export const GATE_X: Matrix2 = [complex(0), complex(1), complex(1), complex(0)]
export const GATE_Y: Matrix2 = [complex(0), complex(0, -1), complex(0, 1), complex(0)]
export const GATE_Z: Matrix2 = [complex(1), complex(0), complex(0), complex(-1)]

const H = 1 / Math.SQRT2
export const GATE_H: Matrix2 = [complex(H), complex(H), complex(H), complex(-H)]

/** Qiskit-style U(θ, φ, λ) = [[cos θ/2, −e^{iλ} sin θ/2], [e^{iφ} sin θ/2, e^{i(φ+λ)} cos θ/2]] */
export function gateU(theta: number, phi: number, lambda: number): Matrix2 {
  const c = Math.cos(theta / 2)
  const s = Math.sin(theta / 2)
  const eLambda = cExp(lambda)
  const ePhi = cExp(phi)
  const ePhiLambda = cExp(phi + lambda)
  return [
    complex(c),
    complex(-eLambda.re * s, -eLambda.im * s),
    complex(ePhi.re * s, ePhi.im * s),
    complex(ePhiLambda.re * c, ePhiLambda.im * c),
  ]
}

export function adjoint(m: Matrix2): Matrix2 {
  return [cConj(m[0]), cConj(m[2]), cConj(m[1]), cConj(m[3])]
}

export const NUM_QUBITS = 3
export const DIM = 1 << NUM_QUBITS
export type State = Complex[]

export function zeroState(): State {
  const state: State = Array.from({ length: DIM }, () => complex(0))
  state[0] = complex(1)
  return state
}

/** Qubit 0 is the most significant bit; qubit 2 the least significant. */
const bitWeight = (qubit: number) => 1 << (NUM_QUBITS - 1 - qubit)

export function applyGate(state: State, qubit: number, m: Matrix2): void {
  const w = bitWeight(qubit)
  const [m00, m01, m10, m11] = m
  for (let i = 0; i < DIM; i++) {
    if (i & w) continue
    const j = i | w
    const a = state[i]
    const b = state[j]
    state[i] = cAdd(cMul(m00, a), cMul(m01, b))
    state[j] = cAdd(cMul(m10, a), cMul(m11, b))
  }
}

export function applyCX(state: State, control: number, target: number): void {
  const cw = bitWeight(control)
  const tw = bitWeight(target)
  for (let i = 0; i < DIM; i++) {
    if (i & cw && !(i & tw)) {
      const j = i | tw
      const tmp = state[i]
      state[i] = state[j]
      state[j] = tmp
    }
  }
}

export function applyCZ(state: State, control: number, target: number): void {
  const cw = bitWeight(control)
  const tw = bitWeight(target)
  for (let i = 0; i < DIM; i++) {
    if (i & cw && i & tw) state[i] = cScale(state[i], -1)
  }
}

/** Projective measurement of one qubit with state collapse. Returns the sampled outcome. */
export function measureQubit(state: State, qubit: number, rng: Rng): number {
  const w = bitWeight(qubit)
  let p1 = 0
  for (let i = 0; i < DIM; i++) {
    if (i & w) p1 += cAbs2(state[i])
  }
  const outcome = rng() < p1 ? 1 : 0
  const keepProbability = outcome === 1 ? p1 : 1 - p1
  const norm = keepProbability > 1e-12 ? 1 / Math.sqrt(keepProbability) : 0
  for (let i = 0; i < DIM; i++) {
    const bit = i & w ? 1 : 0
    state[i] = bit === outcome ? cScale(state[i], norm) : complex(0)
  }
  return outcome
}

/** Bloch vector of a pure single-qubit state [α, β]: (⟨X⟩, ⟨Y⟩, ⟨Z⟩). */
export function qubitBloch(alpha: Complex, beta: Complex): Vec3 {
  const r01 = cMul(alpha, cConj(beta))
  return {
    x: 2 * r01.re,
    y: -2 * r01.im,
    z: cAbs2(alpha) - cAbs2(beta),
  }
}

/** Bloch vector of a single qubit inside a multi-qubit pure state (partial trace). */
export function reducedBloch(state: State, qubit: number): Vec3 {
  const w = bitWeight(qubit)
  let rho00 = 0
  let rho11 = 0
  let r01re = 0
  let r01im = 0
  for (let i = 0; i < DIM; i++) {
    if (i & w) continue
    const a = state[i]
    const b = state[i | w]
    rho00 += cAbs2(a)
    rho11 += cAbs2(b)
    r01re += a.re * b.re + a.im * b.im
    r01im += a.im * b.re - a.re * b.im
  }
  return {
    x: 2 * r01re,
    y: -2 * r01im,
    z: rho00 - rho11,
  }
}

export type Rng = () => number

/** Small deterministic PRNG so the noise benchmark is reproducible across renders. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const PAULIS: Matrix2[] = [GATE_X, GATE_Y, GATE_Z]

/** Gate followed by single-qubit depolarizing Pauli error with probability p. */
export function applyGateNoisy(state: State, qubit: number, m: Matrix2, p: number, rng: Rng): void {
  applyGate(state, qubit, m)
  if (p > 0 && rng() < p) {
    const pauli = PAULIS[Math.min(2, Math.floor(rng() * 3))]
    applyGate(state, qubit, pauli)
  }
}

/** Two-qubit depolarizing error: with probability p apply one of the 15 non-identity Pauli pairs. */
export function applyTwoQubitDepolarizing(
  state: State,
  a: number,
  b: number,
  p: number,
  rng: Rng,
): void {
  if (p <= 0 || rng() >= p) return
  const index = 1 + Math.floor(rng() * 15)
  const pa = index >> 2
  const pb = index & 3
  if (pa > 0) applyGate(state, a, PAULIS[pa - 1])
  if (pb > 0) applyGate(state, b, PAULIS[pb - 1])
}

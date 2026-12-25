import {
  adjoint,
  applyCX,
  applyCZ,
  applyGateNoisy,
  applyTwoQubitDepolarizing,
  complex,
  GATE_H,
  GATE_X,
  GATE_Z,
  gateU,
  measureQubit,
  mulberry32,
  qubitBloch,
  reducedBloch,
  zeroState,
  type Complex,
  type Matrix2,
  type Rng,
  type Vec3,
} from './statevector'

export interface NoiseConfig {
  /** Single-qubit depolarizing probability (applied after every 1q gate). */
  g1: number
  /** Two-qubit depolarizing probability (applied after every CX / CZ). */
  g2: number
  /** Readout bit-flip probability on each measurement. */
  readout: number
}

export const NOISELESS: NoiseConfig = { g1: 0, g2: 0, readout: 0 }

export type ProtocolMode = 'dynamic' | 'deferred'

export interface PayloadState {
  alpha: Complex
  beta: Complex
  theta: number
  phi: number
}

/** |ψ(θ, φ)⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩ — the state U(θ, 0, φ)|0⟩ produces on q0. */
export function payloadState(theta: number, phi: number): PayloadState {
  const alpha = complex(Math.cos(theta / 2))
  const beta = complex(
    Math.cos(phi) * Math.sin(theta / 2),
    Math.sin(phi) * Math.sin(theta / 2),
  )
  return { alpha, beta, theta, phi }
}

export function payloadBloch(theta: number, phi: number): Vec3 {
  const { alpha, beta } = payloadState(theta, phi)
  return qubitBloch(alpha, beta)
}

export interface ShotRecord {
  c0: number
  c1: number
  verify: number
}

function readoutBit(rng: Rng, readoutError: number): number {
  return readoutError > 0 && rng() < readoutError ? 1 : 0
}

function simulateShot(
  theta: number,
  phi: number,
  noise: NoiseConfig,
  rng: Rng,
  mode: ProtocolMode,
): ShotRecord {
  const { g1, g2, readout } = noise
  const state = zeroState()
  const prep = gateU(theta, phi, 0)

  // Stage 1 — Alice prepares her secret payload on q0.
  applyGateNoisy(state, 0, prep, g1, rng)

  // Stage 2 — shared Bell pair |Φ+⟩ on (q1 Alice, q2 Bob): H(1), CX(1,2).
  applyGateNoisy(state, 1, GATE_H, g1, rng)
  applyCX(state, 1, 2)
  applyTwoQubitDepolarizing(state, 1, 2, g2, rng)

  // Stage 3 — Bell-basis encoding on (q0, q1): CX(0,1), H(0).
  applyCX(state, 0, 1)
  applyTwoQubitDepolarizing(state, 0, 1, g2, rng)
  applyGateNoisy(state, 0, GATE_H, g1, rng)

  let c0: number
  let c1: number

  if (mode === 'dynamic') {
    // Stage 4 — mid-circuit measurement of Alice's qubits into c0, c1.
    const trueC0 = measureQubit(state, 0, rng)
    c0 = trueC0 ^ readoutBit(rng, readout)
    const trueC1 = measureQubit(state, 1, rng)
    c1 = trueC1 ^ readoutBit(rng, readout)

    // Stage 5a — real-time classical feed-forward: if c1 then X(2); if c0 then Z(2).
    if (c1 === 1) applyGateNoisy(state, 2, GATE_X, g1, rng)
    if (c0 === 1) applyGateNoisy(state, 2, GATE_Z, g1, rng)
  } else {
    // Deferred measurement: the feed-forward is replaced by coherent controlled gates.
    applyCX(state, 1, 2)
    applyTwoQubitDepolarizing(state, 1, 2, g2, rng)
    applyCZ(state, 0, 2)
    applyTwoQubitDepolarizing(state, 0, 2, g2, rng)
    c0 = measureQubit(state, 0, rng)
    c1 = measureQubit(state, 1, rng)
  }

  // Verification — apply U† on Bob's qubit; a perfect teleportation returns |0⟩.
  const inversePrep: Matrix2 = adjoint(prep)
  applyGateNoisy(state, 2, inversePrep, g1, rng)
  const verify = measureQubit(state, 2, rng) ^ readoutBit(rng, readout)
  return { c0, c1, verify }
}

export interface TeleportationRun {
  mode: ProtocolMode
  shots: number
  theta: number
  phi: number
  /** Counts keyed by Alice's two-bit string in (c1 c0) order. */
  alice: { bits: '00' | '01' | '10' | '11'; count: number }[]
  bobZero: number
  bobOne: number
  fidelity: number
}

export function runTeleportation(params: {
  theta: number
  phi: number
  shots: number
  mode?: ProtocolMode
  noise?: NoiseConfig
  rng?: Rng
}): TeleportationRun {
  const { theta, phi, shots, mode = 'dynamic', noise = NOISELESS, rng = Math.random } = params
  const aliceCounts: Record<string, number> = { '00': 0, '01': 0, '10': 0, '11': 0 }
  let bobZero = 0
  let bobOne = 0

  for (let s = 0; s < shots; s++) {
    const shot = simulateShot(theta, phi, noise, rng, mode)
    aliceCounts[`${shot.c1}${shot.c0}`] += 1
    if (shot.verify === 0) bobZero += 1
    else bobOne += 1
  }

  return {
    mode,
    shots,
    theta,
    phi,
    alice: (['00', '01', '10', '11'] as const).map((bits) => ({
      bits,
      count: aliceCounts[bits],
    })),
    bobZero,
    bobOne,
    fidelity: shots > 0 ? bobZero / shots : 0,
  }
}

export interface TeleportationTrace {
  c0: number
  c1: number
  verify: number
  inputBloch: Vec3
  /** Bob's reduced state after Alice measures, before the Pauli corrections. */
  bobPreCorrectionBloch: Vec3
  /** Bob's state after conditional X/Z — should equal the input vector exactly. */
  bobPostCorrectionBloch: Vec3
  /** Bob's state after U† — should be |0⟩ (north pole). */
  bobAfterInverseBloch: Vec3
}

/** One noiseless dynamic shot, recording Bob's intermediate Bloch vectors for the animation. */
export function traceTeleportationShot(
  theta: number,
  phi: number,
  rng: Rng = Math.random,
): TeleportationTrace {
  const state = zeroState()
  const prep = gateU(theta, phi, 0)

  applyGateNoisy(state, 0, prep, 0, rng)
  applyGateNoisy(state, 1, GATE_H, 0, rng)
  applyCX(state, 1, 2)
  applyCX(state, 0, 1)
  applyGateNoisy(state, 0, GATE_H, 0, rng)

  const c0 = measureQubit(state, 0, rng)
  const c1 = measureQubit(state, 1, rng)
  const bobPreCorrectionBloch = reducedBloch(state, 2)

  if (c1 === 1) applyGateNoisy(state, 2, GATE_X, 0, rng)
  if (c0 === 1) applyGateNoisy(state, 2, GATE_Z, 0, rng)
  const bobPostCorrectionBloch = reducedBloch(state, 2)

  applyGateNoisy(state, 2, adjoint(prep), 0, rng)
  const bobAfterInverseBloch = reducedBloch(state, 2)
  const verify = measureQubit(state, 2, rng)

  return {
    c0,
    c1,
    verify,
    inputBloch: payloadBloch(theta, phi),
    bobPreCorrectionBloch,
    bobPostCorrectionBloch,
    bobAfterInverseBloch,
  }
}

export interface NoiseBenchmarkPoint {
  errorPct: number
  dynamic: number
  deferred: number
}

const NOISE_SWEEP = [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.125, 0.15, 0.175, 0.2]
const STATES_PER_POINT = 5
const SHOTS_PER_STATE = 256

/**
 * Fidelity vs two-qubit depolarizing error p. Single-qubit error scales as p/2 and
 * readout error as p/2. Averaged over random payload states, deterministic (seeded).
 */
export function computeNoiseBenchmark(seed = 1212): NoiseBenchmarkPoint[] {
  const rng = mulberry32(seed)
  const states = Array.from({ length: STATES_PER_POINT }, () => ({
    theta: Math.acos(2 * rng() - 1),
    phi: 2 * Math.PI * rng(),
  }))

  return NOISE_SWEEP.map((g2) => {
    const noise: NoiseConfig = { g1: g2 / 2, g2, readout: g2 / 2 }
    let dynamic = 0
    let deferred = 0
    for (const { theta, phi } of states) {
      dynamic += runTeleportation({
        theta,
        phi,
        shots: SHOTS_PER_STATE,
        mode: 'dynamic',
        noise,
        rng,
      }).fidelity
      deferred += runTeleportation({
        theta,
        phi,
        shots: SHOTS_PER_STATE,
        mode: 'deferred',
        noise,
        rng,
      }).fidelity
    }
    return {
      errorPct: Math.round(g2 * 1000) / 10,
      dynamic: dynamic / states.length,
      deferred: deferred / states.length,
    }
  })
}

export const CLASSICAL_LIMIT = 2 / 3

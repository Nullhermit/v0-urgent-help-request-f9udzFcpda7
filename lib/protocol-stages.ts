export type StageRole = 'alice' | 'bob' | 'slate'

export interface ProtocolStage {
  id: string
  number: string
  name: string
  short: string
  gates: string
  role: StageRole
  summary: string
  why: string
}

export const PROTOCOL_STAGES: ProtocolStage[] = [
  {
    id: 'prepare',
    number: '01',
    name: 'Prepare payload',
    short: 'PREPARE',
    gates: 'U(θ, φ) on q0',
    role: 'alice',
    summary:
      'Alice encodes her secret state |ψ⟩ = cos(θ/2)|0⟩ + e^(iφ) sin(θ/2)|1⟩ on her payload qubit q0.',
    why: 'The amplitudes α and β are never printed, copied, or measured — the unknown state is handed straight to the protocol.',
  },
  {
    id: 'entangle',
    number: '02',
    name: 'Share a Bell pair',
    short: 'ENTANGLE',
    gates: 'H(q1) · CX(q1→q2)',
    role: 'bob',
    summary:
      'Alice (q1) and Bob (q2) each hold one half of the entangled pair |Φ+⟩ = (|00⟩ + |11⟩)/√2 — the only quantum link between them.',
    why: 'One shared ebit plus two classical bits is exactly the resource needed to move one qubit of quantum information. Neither alone is enough.',
  },
  {
    id: 'encode',
    number: '03',
    name: 'Bell-basis encode',
    short: 'BELL ENCODE',
    gates: 'CX(q0→q1) · H(q0)',
    role: 'alice',
    summary:
      'Alice entangles her payload with her half of the pair, then rotates q0 with H — mapping all the information into the joint Bell basis.',
    why: 'This exposes parity and phase relationships between q0 and q1 without ever revealing α or β.',
  },
  {
    id: 'measure',
    number: '04',
    name: 'Measure & transmit',
    short: 'MEASURE',
    gates: 'measure q0 → c0 · q1 → c1',
    role: 'alice',
    summary:
      'Alice measures both qubits mid-circuit. Her payload state collapses and disappears from her side; only two classical bits leave her lab.',
    why: 'The outcomes are uniform — 25% for each of 00, 01, 10, 11 — so they carry zero information about |ψ⟩ and cannot signal faster than light.',
  },
  {
    id: 'feedforward',
    number: '05',
    name: 'Feed-forward & verify',
    short: 'FEED-FORWARD & VERIFY',
    gates: 'if c1: X(q2) · if c0: Z(q2) · U† · M',
    role: 'bob',
    summary:
      'Real-time classical logic applies X to Bob’s qubit when c1 = 1 and Z when c0 = 1. Then U† and a final measurement verify the state arrived.',
    why: 'The conditional gates execute later in the same circuit shot — a dynamic circuit. No direct CX between Alice’s and Bob’s labs is ever needed.',
  },
]

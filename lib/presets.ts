export interface PayloadPreset {
  id: string
  label: string
  caption: string
  thetaDeg: number
  phiDeg: number
}

/** |ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩ evaluated at the six canonical Bloch points. */
export const PAYLOAD_PRESETS: PayloadPreset[] = [
  { id: 'zero', label: '|0⟩', caption: 'ground state · north pole', thetaDeg: 0, phiDeg: 0 },
  { id: 'one', label: '|1⟩', caption: 'excited state · south pole', thetaDeg: 180, phiDeg: 0 },
  { id: 'plus', label: '|+⟩', caption: 'equal superposition on +X', thetaDeg: 90, phiDeg: 0 },
  { id: 'minus', label: '|−⟩', caption: 'phase-flipped superposition on −X', thetaDeg: 90, phiDeg: 180 },
  { id: 'plus-i', label: '|+i⟩', caption: 'round phase +90° on +Y', thetaDeg: 90, phiDeg: 90 },
  { id: 'minus-i', label: '|−i⟩', caption: 'round phase −90° on −Y', thetaDeg: 90, phiDeg: 270 },
]

export function matchPreset(thetaDeg: number, phiDeg: number): string | null {
  return PAYLOAD_PRESETS.find((p) => p.thetaDeg === thetaDeg && p.phiDeg === phiDeg)?.id ?? null
}

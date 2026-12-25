'use client'

import type { CSSProperties } from 'react'
import { PAYLOAD_PRESETS, matchPreset } from '@/lib/presets'
import { degToRad, formatComplex } from '@/lib/quantum/format'
import { cAbs2 } from '@/lib/quantum/statevector'
import { payloadState } from '@/lib/quantum/teleportation'
import { Panel, PanelHeader } from './panel'

interface PayloadPanelProps {
  thetaDeg: number
  phiDeg: number
  onThetaChange: (deg: number) => void
  onPhiChange: (deg: number) => void
  onSelectPreset: (thetaDeg: number, phiDeg: number) => void
}

export function PayloadPanel({
  thetaDeg,
  phiDeg,
  onThetaChange,
  onPhiChange,
  onSelectPreset,
}: PayloadPanelProps) {
  const { alpha, beta } = payloadState(degToRad(thetaDeg), degToRad(phiDeg))
  const p0 = cAbs2(alpha)
  const p1 = cAbs2(beta)
  const activePreset = matchPreset(thetaDeg, phiDeg)

  return (
    <Panel className="flex h-full flex-col">
      <PanelHeader
        eyebrow="Alice · q0"
        title="Secret payload state"
        accessory={
          <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            Unknown to Bob
          </span>
        }
      />

      <div className="flex flex-1 flex-col gap-4 px-5 pb-5">
        <div>
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Canonical states
          </p>
          <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Preset payload states">
            {PAYLOAD_PRESETS.map((preset) => {
              const isActive = activePreset === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isActive}
                  title={`${preset.label} — ${preset.caption}`}
                  onClick={() => onSelectPreset(preset.thetaDeg, preset.phiDeg)}
                  className={`rounded-lg border px-1 py-1.5 font-mono text-[11px] transition-colors ${
                    isActive
                      ? 'border-alice/70 bg-alice/10 text-alice'
                      : 'border-border text-muted-foreground hover:border-input hover:text-foreground'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-3.5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="payload-theta" className="text-[13px] text-foreground">
                Polar angle <span className="font-mono text-[12px] text-muted-foreground">θ</span>
              </label>
              <span className="font-mono text-[12px] text-alice">{thetaDeg}°</span>
            </div>
            <input
              id="payload-theta"
              type="range"
              min={0}
              max={180}
              step={1}
              value={thetaDeg}
              onChange={(event) => onThetaChange(Number(event.target.value))}
              className="lab-range mt-1"
              style={{ '--range-fill': `${(thetaDeg / 180) * 100}%` } as CSSProperties}
            />
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              Latitude on the sphere: 0° is |0⟩ at the north pole, 180° is |1⟩.
            </p>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="payload-phi" className="text-[13px] text-foreground">
                Azimuth <span className="font-mono text-[12px] text-muted-foreground">φ</span>
              </label>
              <span className="font-mono text-[12px] text-alice">{phiDeg}°</span>
            </div>
            <input
              id="payload-phi"
              type="range"
              min={0}
              max={360}
              step={1}
              value={phiDeg}
              onChange={(event) => onPhiChange(Number(event.target.value))}
              className="lab-range mt-1"
              style={{ '--range-fill': `${(phiDeg / 360) * 100}%` } as CSSProperties}
            />
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              Phase around the Z axis: 0° points to |+⟩, 90° to |+i⟩.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-muted/50 p-3.5">
          <p className="font-mono text-[10px] tracking-[0.08em] text-muted-foreground">
            |ψ⟩ = α|0⟩ + β|1⟩
          </p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-[12px]">
            <dt className="text-alice">α</dt>
            <dd className="text-foreground">{formatComplex(alpha)}</dd>
            <dt className="text-alice">β</dt>
            <dd className="text-foreground">{formatComplex(beta)}</dd>
          </dl>

          <div className="mt-3">
            <div
              className="flex h-1.5 w-full overflow-hidden rounded-full border border-border bg-background"
              role="img"
              aria-label={`Direct measurement probabilities: P(0) = ${(p0 * 100).toFixed(1)}%, P(1) = ${(p1 * 100).toFixed(1)}%`}
            >
              <div
                className="h-full bg-alice transition-[width] duration-300 ease-out"
                style={{ width: `${p0 * 100}%` }}
              />
              <div
                className="h-full transition-[width] duration-300 ease-out"
                style={{ width: `${p1 * 100}%`, backgroundColor: 'rgba(242, 177, 76, 0.32)' }}
              />
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-muted-foreground">
              <span>P(0) = {(p0 * 100).toFixed(1)}%</span>
              <span>P(1) = {(p1 * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>

        <p className="mt-auto border-t border-border pt-3 font-mono text-[10.5px] leading-relaxed text-muted-foreground">
          Bob never receives θ or φ — only the two classical bits c1 c0 measured mid-circuit.
        </p>
      </div>
    </Panel>
  )
}

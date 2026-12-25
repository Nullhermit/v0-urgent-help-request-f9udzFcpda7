'use client'

import { blochDistance, formatVec } from '@/lib/quantum/format'
import type { Vec3 } from '@/lib/quantum/statevector'
import { BlochSphere } from './bloch-sphere'
import { Panel } from './panel'

interface BlochPanelProps {
  input: Vec3
  output: Vec3 | null
  outputNote: string
  thetaDeg: number
  phiDeg: number
  caption: string
  reducedMotion: boolean
}

export function BlochPanel({
  input,
  output,
  outputNote,
  thetaDeg,
  phiDeg,
  caption,
  reducedMotion,
}: BlochPanelProps) {
  const distance = output ? blochDistance(input, output) : null

  const sphereLabel = `Bloch sphere. Alice's input vector |psi> points to ${formatVec(input)}.${
    output
      ? ` Bob's qubit currently points to ${formatVec(output)} (${outputNote}).`
      : ' Bob has no teleported state yet.'
  }`

  return (
    <Panel className="flex h-full flex-col overflow-hidden">
      <header className="flex items-center justify-between gap-3 px-5 pb-1 pt-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            State geometry
          </p>
          <h2 className="mt-0.5 text-[15px] font-medium tracking-tight text-foreground">
            Bloch sphere
          </h2>
        </div>
        <ul className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 font-mono text-[10px] text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-alice" aria-hidden />
            Alice · input |ψ⟩
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-bob" aria-hidden />
            Bob · teleported
          </li>
        </ul>
      </header>

      <div className="relative h-[300px] w-full sm:h-[350px]">
        <BlochSphere input={input} output={output} autoRotate={!reducedMotion} />
        <span
          className="pointer-events-none absolute bottom-2 right-3 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground/80"
          aria-hidden
        >
          drag to rotate
        </span>
        <p className="sr-only">{sphereLabel}</p>
      </div>

      <p className="min-h-[3.25rem] px-5 pb-3 text-pretty text-[12px] leading-relaxed text-muted-foreground">
        {caption}
      </p>

      <dl className="mt-auto grid grid-cols-1 divide-y divide-border border-t border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-4 py-3">
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-alice">
            Input · Alice
          </dt>
          <dd className="mt-1 whitespace-nowrap font-mono text-[10px] text-foreground">
            {formatVec(input)}
          </dd>
          <dd className="mt-0.5 font-mono text-[9.5px] text-muted-foreground">
            x, y, z · θ {thetaDeg}° · φ {phiDeg}°
          </dd>
        </div>
        <div className="px-4 py-3">
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-bob">
            Bob state
          </dt>
          <dd className="mt-1 whitespace-nowrap font-mono text-[10px] text-foreground">
            {output ? formatVec(output) : '—'}
          </dd>
          <dd className="mt-0.5 font-mono text-[9.5px] text-muted-foreground">
            {output ? outputNote : 'awaiting teleport'}
          </dd>
        </div>
        <div className="px-4 py-3">
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            Bloch distance Δ
          </dt>
          <dd className="mt-1 font-mono text-[10.5px] text-foreground">
            {distance === null ? '—' : distance < 0.0005 ? '0.000' : distance.toFixed(3)}
          </dd>
          <dd className="mt-0.5 font-mono text-[9.5px] text-muted-foreground">
            0.000 = exact match
          </dd>
        </div>
      </dl>
    </Panel>
  )
}

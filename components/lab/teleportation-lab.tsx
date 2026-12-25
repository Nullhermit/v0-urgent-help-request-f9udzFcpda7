'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '@/hooks/use-reduced-motion'
import { degToRad } from '@/lib/quantum/format'
import type { Vec3 } from '@/lib/quantum/statevector'
import {
  payloadBloch,
  runTeleportation,
  traceTeleportationShot,
  type TeleportationRun,
  type TeleportationTrace,
} from '@/lib/quantum/teleportation'
import { BlochPanel } from './bloch-panel'
import { CircuitDiagram, type CircuitShotView } from './circuit-diagram'
import { FieldNotes } from './field-notes'
import { NoiseBenchmark } from './noise-benchmark'
import { Panel, PanelHeader } from './panel'
import { PayloadPanel } from './payload-panel'
import { ProtocolStrip } from './protocol-strip'
import { AliceBitsPanel, BobVerificationPanel } from './run-results'

const SHOTS_PER_RUN = 2048

interface ShotState {
  trace: TeleportationTrace
  phase: 0 | 1 | 2 | 3
}

const FACTS = [
  { label: 'Resource', value: '1 Bell pair' },
  { label: 'Classical', value: '2 bits' },
  { label: 'Qubits moved', value: '0' },
]

export function TeleportationLab() {
  const [thetaDeg, setThetaDeg] = useState(90)
  const [phiDeg, setPhiDeg] = useState(60)
  const [activeStage, setActiveStage] = useState<number | null>(null)
  const [shot, setShot] = useState<ShotState | null>(null)
  const [run, setRun] = useState<TeleportationRun | null>(null)
  const [playing, setPlaying] = useState(false)
  const timers = useRef<number[]>([])
  const reducedMotion = usePrefersReducedMotion()

  const clearTimers = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id)
    timers.current = []
  }, [])

  useEffect(() => clearTimers, [clearTimers])

  const resetResults = useCallback(() => {
    clearTimers()
    setPlaying(false)
    setShot(null)
    setRun(null)
  }, [clearTimers])

  const theta = degToRad(thetaDeg)
  const phi = degToRad(phiDeg)
  const inputBloch = useMemo(() => payloadBloch(theta, phi), [theta, phi])

  const handleTheta = (deg: number) => {
    resetResults()
    setThetaDeg(deg)
  }

  const handlePhi = (deg: number) => {
    resetResults()
    setPhiDeg(deg)
  }

  const handlePreset = (nextTheta: number, nextPhi: number) => {
    resetResults()
    setThetaDeg(nextTheta)
    setPhiDeg(nextPhi)
  }

  const handleSelectStage = (index: number) => {
    if (playing) {
      clearTimers()
      setPlaying(false)
      setShot((current) => (current ? { ...current, phase: 3 } : current))
    }
    setActiveStage((current) => (current === index ? null : index))
  }

  const handleSingleShot = () => {
    clearTimers()
    const trace = traceTeleportationShot(theta, phi)
    setShot({ trace, phase: 0 })
    setPlaying(true)
    setActiveStage(0)

    if (reducedMotion) {
      setShot({ trace, phase: 3 })
      setPlaying(false)
      setActiveStage(null)
      return
    }

    const timeline: [number, () => void][] = [
      [700, () => setActiveStage(1)],
      [1400, () => setActiveStage(2)],
      [
        2000,
        () => {
          setActiveStage(3)
          setShot({ trace, phase: 1 })
        },
      ],
      [
        3000,
        () => {
          setActiveStage(4)
          setShot({ trace, phase: 2 })
        },
      ],
      [
        3900,
        () => {
          setShot({ trace, phase: 3 })
          setPlaying(false)
        },
      ],
      [5200, () => setActiveStage((current) => (current === 4 ? null : current))],
    ]
    timers.current = timeline.map(([delay, action]) => window.setTimeout(action, delay))
  }

  const handleBatch = () => {
    clearTimers()
    setPlaying(false)
    setActiveStage(null)
    setShot(null)
    setRun(runTeleportation({ theta, phi, shots: SHOTS_PER_RUN, mode: 'dynamic' }))
  }

  const handleReset = () => {
    resetResults()
    setActiveStage(null)
  }

  let outputBloch: Vec3 | null = null
  let outputNote = '—'
  let caption = 'Drag to rotate. Amber is Alice’s input |ψ⟩; cyan is Bob’s reconstructed state.'

  if (shot) {
    if (shot.phase === 0) {
      if (activeStage === 1) caption = 'Creating the Bell pair on q1 and q2: H on q1, then CX from q1 to q2.'
      else if (activeStage === 2) caption = 'Rotating into the Bell basis: CX from q0 to q1, then H on q0.'
      else caption = 'Preparing Alice’s secret payload on q0 with U(θ, φ) — the state is never copied.'
    } else if (shot.phase === 1) {
      outputBloch = shot.trace.bobPreCorrectionBloch
      outputNote = 'pre-correction'
      const { c0, c1 } = shot.trace
      const rotation = c1 === 1 ? (c0 === 1 ? 'XZ' : 'X') : c0 === 1 ? 'Z' : 'identity'
      caption =
        rotation === 'identity'
          ? `Alice’s bits are c1 c0 = ${c1}${c0}: Bob’s qubit is already |ψ⟩ — the identity correction fires no gates.`
          : `Alice’s bits are c1 c0 = ${c1}${c0}: Bob’s qubit holds ${rotation}·|ψ⟩. Watch the conditional gates switched on by those bits undo it.`
    } else if (shot.phase === 2) {
      outputBloch = shot.trace.bobPostCorrectionBloch
      outputNote = 'reconstructed'
      caption = 'Feed-forward corrections applied. Bob’s vector locks onto Alice’s original state — the teleportation is complete.'
    } else {
      outputBloch = shot.trace.bobPostCorrectionBloch
      outputNote = 'reconstructed'
      caption = `U† applied on q2 and measured: v = ${shot.trace.verify}. Bob’s qubit really held |ψ⟩, so the inverse preparation maps it back to |0⟩ every time.`
    }
  } else if (run) {
    outputBloch = inputBloch
    outputNote = 'reconstructed'
    caption = `Batch complete: across ${run.shots.toLocaleString('en-US')} shots Bob’s qubit matches the input exactly in the ideal simulation.`
  }

  const shotView: CircuitShotView | null = shot
    ? {
        c0: shot.phase >= 1 ? shot.trace.c0 : null,
        c1: shot.phase >= 1 ? shot.trace.c1 : null,
        verify: shot.phase >= 3 ? shot.trace.verify : null,
        phase: shot.phase,
      }
    : null

  const hasResult = run !== null || shot !== null

  return (
    <div className="lab-backdrop min-h-dvh">
      <a
        href="#circuit"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-bob focus:px-3 focus:py-2 focus:font-mono focus:text-[12px] focus:text-secondary-foreground"
      >
        Skip to the circuit
      </a>

      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-14 pt-7 sm:px-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-bob">
              Project 12 · Dynamic circuits · Quantum communication
            </p>
            <h1 className="mt-2 text-balance text-4xl font-medium leading-[1.02] tracking-tight text-foreground md:text-[46px]">
              Teleport a quantum state
            </h1>
            <p className="mt-3 max-w-xl text-pretty text-[15px] leading-relaxed text-muted-foreground">
              Alice’s secret qubit vanishes on her side and reappears on Bob’s — carried by one
              shared Bell pair, two classical bits, and mid-circuit feed-forward. No physical qubit
              travels, and nothing is copied.
            </p>
          </div>

          <dl className="grid shrink-0 grid-cols-3 divide-x divide-border overflow-hidden rounded-xl border border-border bg-card font-mono">
            {FACTS.map((fact, index) => (
              <div key={fact.label} className="px-4 py-2.5">
                <dt className="whitespace-nowrap text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                  {fact.label}
                </dt>
                <dd
                  className={`mt-0.5 whitespace-nowrap text-[12.5px] ${
                    index === 2 ? 'text-bob' : 'text-foreground'
                  }`}
                >
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </header>

        <ProtocolStrip activeStage={activeStage} onSelect={handleSelectStage} />

        <div className="grid gap-5 md:grid-cols-12">
          <div className="md:col-span-7">
            <BlochPanel
              input={inputBloch}
              output={outputBloch}
              outputNote={outputNote}
              thetaDeg={thetaDeg}
              phiDeg={phiDeg}
              caption={caption}
              reducedMotion={reducedMotion}
            />
          </div>
          <div className="md:col-span-5">
            <PayloadPanel
              thetaDeg={thetaDeg}
              phiDeg={phiDeg}
              onThetaChange={handleTheta}
              onPhiChange={handlePhi}
              onSelectPreset={handlePreset}
            />
          </div>
        </div>

        <div id="circuit" className="scroll-mt-4">
          <Panel>
            <PanelHeader
              eyebrow="Dynamic circuit · 3 qubits · 2 classical bits"
              title="Mid-circuit measurement and real-time feed-forward"
              accessory={
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSingleShot}
                    disabled={playing}
                    className="inline-flex items-center justify-center rounded-lg bg-bob px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary-foreground transition-colors hover:bg-bob/90 disabled:cursor-wait disabled:opacity-60"
                  >
                    {playing ? 'Teleporting…' : 'Teleport one shot'}
                  </button>
                  <button
                    type="button"
                    onClick={handleBatch}
                    className="inline-flex items-center justify-center rounded-lg border border-alice/60 bg-alice/10 px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-alice transition-colors hover:bg-alice/15"
                  >
                    Run 2,048 shots
                  </button>
                  {hasResult && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded-lg px-2.5 py-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Reset
                    </button>
                  )}
                </div>
              }
            />
            <div className="px-3 pb-3 sm:px-4">
              <CircuitDiagram activeStage={activeStage} shot={shotView} />
            </div>
            <p className="border-t border-border px-5 py-3 text-pretty font-mono text-[10px] leading-relaxed text-muted-foreground">
              Double lines are classical wires. X and Z are conditional gates (if_test) executed
              inside the same shot — Bob never touches Alice’s qubits. U† then measures Bob’s qubit:
              it reads 0 only when the state arrived intact.
            </p>
          </Panel>
        </div>

        <p className="sr-only" aria-live="polite">
          {caption}
        </p>

        <div className="grid gap-5 md:grid-cols-2">
          <AliceBitsPanel run={run} />
          <BobVerificationPanel run={run} />
        </div>

        <NoiseBenchmark />

        <FieldNotes />

        <footer className="flex flex-col gap-1.5 border-t border-border pt-4 font-mono text-[10px] leading-relaxed text-muted-foreground sm:flex-row sm:justify-between sm:gap-8">
          <p>
            Built from Project 12 — Quantum Teleportation Protocol with Mid-Circuit Feed-Forward,
            Quantum Computing Internship Handbook.
          </p>
          <p className="sm:text-right">
            Runs entirely in your browser: 3-qubit statevector · projective mid-circuit measurement
            · conditional X/Z feed-forward · seeded depolarizing noise.
          </p>
        </footer>
      </div>
    </div>
  )
}

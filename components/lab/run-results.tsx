'use client'

import { CLASSICAL_LIMIT, type TeleportationRun } from '@/lib/quantum/teleportation'
import { Panel, PanelHeader } from './panel'

const ALICE_ORDER = ['00', '01', '10', '11'] as const

export function AliceBitsPanel({ run }: { run: TeleportationRun | null }) {
  const total = run?.shots ?? 0

  return (
    <Panel className="flex h-full flex-col">
      <PanelHeader
        eyebrow="Stage 04 · Alice's readout"
        title="Classical bits c1 c0"
        accessory={
          <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9.5px] text-muted-foreground">
            {run ? `${run.shots.toLocaleString('en-US')} shots` : 'no shots yet'}
          </span>
        }
      />
      <div className="flex flex-1 flex-col px-5 pb-5">
        <ul className="space-y-2.5">
          {ALICE_ORDER.map((bits) => {
            const count = run?.alice.find((entry) => entry.bits === bits)?.count ?? 0
            const pct = total > 0 ? (count / total) * 100 : 0
            return (
              <li key={bits} className="grid grid-cols-[2rem_1fr_6.6rem] items-center gap-3">
                <span className="font-mono text-[12px] text-foreground">{bits}</span>
                <div className="relative h-2 overflow-hidden rounded-full bg-background">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-alice transition-[width] duration-500 ease-out"
                    style={{ width: `${pct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 w-px bg-muted-foreground/70"
                    style={{ left: '25%' }}
                    aria-hidden
                  />
                </div>
                <span className="text-right font-mono text-[10.5px] text-muted-foreground">
                  {run ? `${pct.toFixed(1)}% · ${count.toLocaleString('en-US')}` : '—'}
                </span>
              </li>
            )
          })}
        </ul>
        <p className="mt-3 font-mono text-[10px] text-muted-foreground">
          <span className="text-alice">│</span> marker = ideal 25%
        </p>
        <p className="mt-3 text-pretty text-[12.5px] leading-relaxed text-muted-foreground">
          Whatever |ψ⟩ is, every pair shows up about a quarter of the time. Alice&apos;s measurement
          reveals nothing about the payload, and nothing reaches Bob faster than these two classical
          bits.
        </p>
        {!run && (
          <p className="mt-2 font-mono text-[10.5px] leading-relaxed text-muted-foreground">
            Press <span className="text-foreground">Run 2,048 shots</span> to fill the histogram.
          </p>
        )}
      </div>
    </Panel>
  )
}

export function BobVerificationPanel({ run }: { run: TeleportationRun | null }) {
  const fidelity = run?.fidelity ?? null
  const aboveLimit = fidelity !== null && fidelity >= CLASSICAL_LIMIT

  return (
    <Panel className="flex h-full flex-col">
      <PanelHeader
        eyebrow="Stage 05 · Verified by uncomputation"
        title="Bob's fidelity F"
        accessory={
          <span
            className="rounded-full border px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em]"
            style={{
              borderColor: fidelity === null ? undefined : aboveLimit ? '#3FD6C866' : '#F0657A66',
              color: fidelity === null ? undefined : aboveLimit ? '#3FD6C8' : '#F0657A',
            }}
          >
            {fidelity === null ? 'awaiting run' : aboveLimit ? 'quantum regime' : 'below classical limit'}
          </span>
        }
      />
      <div className="flex flex-1 flex-col px-5 pb-5">
        <div className="flex items-end justify-between gap-4">
          <p className="font-mono text-[40px] leading-none tracking-tight text-bob">
            {fidelity === null ? '—' : fidelity.toFixed(3)}
          </p>
          <p className="max-w-[15rem] text-right text-[11.5px] leading-relaxed text-muted-foreground">
            fraction of shots where U† maps Bob&apos;s qubit back to |0⟩
          </p>
        </div>

        <div className="relative mt-7">
          <p
            className="absolute -top-5 -translate-x-1/2 whitespace-nowrap font-mono text-[9.5px] text-noise"
            style={{ left: `${CLASSICAL_LIMIT * 100}%` }}
          >
            2/3 classical limit
          </p>
          <div className="relative h-2 rounded-full bg-background">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-bob transition-[width] duration-700 ease-out"
              style={{ width: `${(fidelity ?? 0) * 100}%` }}
            />
            <div
              className="absolute -bottom-1 -top-1 w-px bg-noise"
              style={{ left: `${CLASSICAL_LIMIT * 100}%` }}
              aria-hidden
            />
          </div>
          <div className="mt-2 flex justify-between font-mono text-[10px] text-muted-foreground">
            <span>0.000</span>
            <span>1.000</span>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2">
            <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-bob">
              measured 0
            </dt>
            <dd className="mt-0.5 font-mono text-[15px] text-foreground">
              {run ? run.bobZero.toLocaleString('en-US') : '—'}
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2">
            <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-noise">
              measured 1
            </dt>
            <dd className="mt-0.5 font-mono text-[15px] text-foreground">
              {run ? run.bobOne.toLocaleString('en-US') : '—'}
            </dd>
          </div>
        </dl>

        <p className="mt-3.5 text-pretty text-[12.5px] leading-relaxed text-muted-foreground">
          {run && fidelity !== null
            ? aboveLimit
              ? 'Comfortably above the 2/3 ceiling: the state arrived through entanglement, not through a classical measurement-and-prepare channel.'
              : 'Below the classical limit — noise has washed out the quantum channel.'
            : 'Without entanglement, measuring and re-preparing a qubit tops out at F = 2/3 on average. Beat it to prove genuine quantum teleportation.'}
        </p>
      </div>
    </Panel>
  )
}

'use client'

import { COLORS } from '@/lib/colors'
import { PROTOCOL_STAGES } from '@/lib/protocol-stages'

export interface CircuitShotView {
  c0: number | null
  c1: number | null
  verify: number | null
  phase: 0 | 1 | 2 | 3
}

interface CircuitDiagramProps {
  activeStage: number | null
  shot: CircuitShotView | null
}

const ROW = { q0: 58, q1: 108, q2: 158, c0: 206, c1: 232 } as const

const BANDS = [
  { from: 96, to: 198 },
  { from: 202, to: 332 },
  { from: 336, to: 460 },
  { from: 464, to: 566 },
  { from: 570, to: 896 },
]

const VIEW_W = 900
const VIEW_H = 284
const GATE_FILL = COLORS.card
const FADE = { transition: 'opacity 220ms ease' }

function segmentsBetween(fromY: number, toY: number, gaps: number[]): [number, number][] {
  const parts: [number, number][] = []
  let cursor = fromY
  for (const gap of gaps) {
    if (gap - 6 > cursor) parts.push([cursor, gap - 6])
    cursor = Math.max(cursor, gap + 6)
  }
  if (toY > cursor) parts.push([cursor, toY])
  return parts
}

function Askew({
  stage,
  activeStage,
  children,
}: {
  stage: number
  activeStage: number | null
  children: React.ReactNode
}) {
  const dimmed = activeStage !== null && activeStage !== stage
  return (
    <g opacity={dimmed ? 0.24 : 1} style={FADE}>
      {children}
    </g>
  )
}

function GateBox({
  x,
  y,
  label,
  color,
  stage,
  activeStage,
  width = 30,
}: {
  x: number
  y: number
  label: string
  color: string
  stage: number
  activeStage: number | null
  width?: number
}) {
  return (
    <Askew stage={stage} activeStage={activeStage}>
      <rect
        x={x - width / 2}
        y={y - 15}
        width={width}
        height={30}
        rx={7}
        fill={GATE_FILL}
        stroke={color}
        strokeWidth={1.4}
      />
      <text
        x={x}
        y={y + 4.3}
        textAnchor="middle"
        className="font-mono text-[12.5px] font-semibold"
        fill={color}
      >
        {label}
      </text>
    </Askew>
  )
}

function CnotGate({
  x,
  controlY,
  targetY,
  color,
  stage,
  activeStage,
}: {
  x: number
  controlY: number
  targetY: number
  color: string
  stage: number
  activeStage: number | null
}) {
  return (
    <Askew stage={stage} activeStage={activeStage}>
      <line x1={x} x2={x} y1={controlY} y2={targetY} stroke={color} strokeWidth={1.4} />
      <circle cx={x} cy={controlY} r={4.2} fill={color} />
      <circle cx={x} cy={targetY} r={10} fill={GATE_FILL} stroke={color} strokeWidth={1.4} />
      <line x1={x - 10} x2={x + 10} y1={targetY} y2={targetY} stroke={color} strokeWidth={1.4} />
      <line x1={x} x2={x} y1={targetY - 10} y2={targetY + 10} stroke={color} strokeWidth={1.4} />
    </Askew>
  )
}

function MeasureBox({
  x,
  y,
  color,
  stage,
  activeStage,
}: {
  x: number
  y: number
  color: string
  stage: number
  activeStage: number | null
}) {
  return (
    <Askew stage={stage} activeStage={activeStage}>
      <rect
        x={x - 17}
        y={y - 15}
        width={34}
        height={30}
        rx={7}
        fill={GATE_FILL}
        stroke={color}
        strokeWidth={1.4}
      />
      <text
        x={x}
        y={y + 4.2}
        textAnchor="middle"
        className="font-mono text-[12.5px] font-semibold"
        fill={COLORS.text}
      >
        M
      </text>
    </Askew>
  )
}

function DropArrow({
  x,
  fromY,
  toY,
  gaps,
  color,
  stage,
  activeStage,
}: {
  x: number
  fromY: number
  toY: number
  gaps: number[]
  color: string
  stage: number
  activeStage: number | null
}) {
  const parts = segmentsBetween(fromY, toY - 7, gaps)
  return (
    <Askew stage={stage} activeStage={activeStage}>
      {parts.map(([a, b], index) => (
        <line key={index} x1={x} x2={x} y1={a} y2={b} stroke={color} strokeWidth={1.3} />
      ))}
      <polygon
        points={`${x - 4.2},${toY - 7} ${x + 4.2},${toY - 7} ${x},${toY}`}
        fill={color}
      />
    </Askew>
  )
}

function ConditionalGate({
  x,
  y,
  label,
  condition,
  laneY,
  gaps,
  stage,
  activeStage,
  triggered,
}: {
  x: number
  y: number
  label: string
  condition: string
  laneY: number
  gaps: number[]
  stage: number
  activeStage: number | null
  triggered: boolean
}) {
  const lineColor = triggered ? COLORS.bob : COLORS.slate
  const parts = segmentsBetween(y + 15, laneY, gaps)
  return (
    <Askew stage={stage} activeStage={activeStage}>
      <text
        x={x}
        y={y - 21}
        textAnchor="middle"
        className="font-mono text-[9px]"
        fill={COLORS.mutedText}
      >
        {condition}
      </text>
      {parts.map(([a, b], index) => (
        <line
          key={index}
          x1={x}
          x2={x}
          y1={a}
          y2={b}
          stroke={lineColor}
          strokeWidth={triggered ? 1.7 : 1.2}
        />
      ))}
      <circle cx={x} cy={laneY} r={3.6} fill={lineColor} />
      <rect
        x={x - 15}
        y={y - 15}
        width={30}
        height={30}
        rx={7}
        fill={triggered ? COLORS.bob : GATE_FILL}
        stroke={COLORS.bob}
        strokeWidth={triggered ? 1.9 : 1.4}
        style={{ transition: 'fill 200ms ease' }}
      />
      <text
        x={x}
        y={y + 4.3}
        textAnchor="middle"
        className="font-mono text-[12.5px] font-semibold"
        fill={triggered ? COLORS.ink : COLORS.bob}
      >
        {label}
      </text>
    </Askew>
  )
}

function BitPill({
  x,
  y,
  value,
  color,
}: {
  x: number
  y: number
  value: number | null
  color: string
}) {
  const known = value !== null
  return (
    <g>
      <rect
        x={x - 13}
        y={y - 9}
        width={26}
        height={18}
        rx={5}
        fill={known ? `${color}22` : GATE_FILL}
        stroke={known ? color : COLORS.border}
        strokeWidth={1.1}
        style={{ transition: 'fill 200ms ease' }}
      />
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        className="font-mono text-[11px] font-semibold"
        fill={known ? color : COLORS.mutedText}
      >
        {known ? value : '–'}
      </text>
    </g>
  )
}

export function CircuitDiagram({ activeStage, shot }: CircuitDiagramProps) {
  const colors = PROTOCOL_STAGES.map((stage) => COLORS[stage.role])
  const correctionsApplied = shot !== null && shot.phase >= 2

  const c0 = shot !== null && shot.phase >= 1 ? shot.c0 : null
  const c1 = shot !== null && shot.phase >= 1 ? shot.c1 : null
  const verify = shot !== null && shot.phase >= 3 ? shot.verify : null
  const xTriggered = correctionsApplied && c1 === 1
  const zTriggered = correctionsApplied && c0 === 1

  return (
    <>
      <div className="overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-auto w-full min-w-[720px]"
          role="img"
          aria-label="Teleportation circuit: q0 carries Alice's payload, q1 is Alice's half of a Bell pair, q2 is Bob's receiver. Gates: U(theta, phi) on q0; H on q1; CX q1 to q2; CX q0 to q1; H on q0; measure q0 into c0 and q1 into c1; conditional X on q2 if c1 equals 1; conditional Z on q2 if c0 equals 1; U-dagger on q2; measure q2 into verification bit v."
        >
          {PROTOCOL_STAGES.map((stage, index) => {
            const band = BANDS[index]
            const color = colors[index]
            const isActive = activeStage === index
            return (
              <g key={stage.id}>
                <rect
                  x={band.from}
                  y={4}
                  width={band.to - band.from}
                  height={272}
                  rx={12}
                  fill={isActive ? `${color}12` : 'rgba(233,238,247,0.014)'}
                  stroke={isActive ? `${color}70` : COLORS.border}
                  strokeWidth={1}
                  style={{ transition: 'fill 220ms ease, stroke 220ms ease' }}
                />
                <text
                  x={band.from + 10}
                  y={20}
                  className="font-mono text-[9.5px] tracking-[0.12em]"
                  fill={isActive ? color : COLORS.mutedText}
                  style={{ transition: 'fill 220ms ease' }}
                >
                  {stage.number} {stage.short}
                </text>
              </g>
            )
          })}

          {[ROW.q0, ROW.q1, ROW.q2].map((y) => (
            <line key={y} x1={92} x2={886} y1={y} y2={y} stroke={COLORS.gridStrong} strokeWidth={1.2} />
          ))}

          {[ROW.c0, ROW.c1].map((y) => (
            <g key={y}>
              <line
                x1={92}
                x2={886}
                y1={y - 2.2}
                y2={y - 2.2}
                stroke={COLORS.gridStrong}
                strokeWidth={1.1}
              />
              <line
                x1={92}
                x2={886}
                y1={y + 2.2}
                y2={y + 2.2}
                stroke={COLORS.gridStrong}
                strokeWidth={1.1}
              />
            </g>
          ))}

          {/* Measurement drops and classical control lines sit behind the gate boxes */}
          <DropArrow
            x={490}
            fromY={ROW.q0 + 15}
            toY={ROW.c0}
            gaps={[ROW.q1, ROW.q2]}
            color={COLORS.alice}
            stage={3}
            activeStage={activeStage}
          />
          <DropArrow
            x={534}
            fromY={ROW.q1 + 15}
            toY={ROW.c1}
            gaps={[ROW.q2]}
            color={COLORS.alice}
            stage={3}
            activeStage={activeStage}
          />

          {/* Stage 1 — prepare payload */}
          <GateBox
            x={146}
            y={ROW.q0}
            label="U(θ,φ)"
            color={COLORS.alice}
            stage={0}
            activeStage={activeStage}
            width={64}
          />

          {/* Stage 2 — Bell pair on (q1, q2) */}
          <GateBox x={242} y={ROW.q1} label="H" color={COLORS.bob} stage={1} activeStage={activeStage} />
          <CnotGate
            x={298}
            controlY={ROW.q1}
            targetY={ROW.q2}
            color={COLORS.bob}
            stage={1}
            activeStage={activeStage}
          />

          {/* Stage 3 — Bell-basis encoding on (q0, q1) */}
          <CnotGate
            x={374}
            controlY={ROW.q0}
            targetY={ROW.q1}
            color={COLORS.alice}
            stage={2}
            activeStage={activeStage}
          />
          <GateBox x={426} y={ROW.q0} label="H" color={COLORS.alice} stage={2} activeStage={activeStage} />

          {/* Stage 4 — mid-circuit measurements into c0, c1 */}
          <MeasureBox x={490} y={ROW.q0} color={COLORS.alice} stage={3} activeStage={activeStage} />
          <MeasureBox x={534} y={ROW.q1} color={COLORS.alice} stage={3} activeStage={activeStage} />

          {/* Stage 5 — feed-forward corrections, U† and verification */}
          <ConditionalGate
            x={606}
            y={ROW.q2}
            label="X"
            condition="if c1=1"
            laneY={ROW.c1}
            gaps={[ROW.c0]}
            stage={4}
            activeStage={activeStage}
            triggered={xTriggered}
          />
          <ConditionalGate
            x={662}
            y={ROW.q2}
            label="Z"
            condition="if c0=1"
            laneY={ROW.c0}
            gaps={[]}
            stage={4}
            activeStage={activeStage}
            triggered={zTriggered}
          />
          <GateBox
            x={726}
            y={ROW.q2}
            label="U†"
            color={COLORS.bob}
            stage={4}
            activeStage={activeStage}
            width={40}
          />
          <MeasureBox x={778} y={ROW.q2} color={COLORS.bob} stage={4} activeStage={activeStage} />

          {/* Verification readout */}
          <g>
            <rect
              x={812}
              y={ROW.q2 - 11}
              width={56}
              height={22}
              rx={6}
              fill={verify !== null ? `${COLORS.bob}1f` : GATE_FILL}
              stroke={verify !== null ? COLORS.bob : COLORS.border}
              strokeWidth={1.1}
              style={{ transition: 'fill 200ms ease' }}
            />
            <text
              x={840}
              y={ROW.q2 + 3.6}
              textAnchor="middle"
              className="font-mono text-[10.5px] font-semibold"
              fill={verify !== null ? COLORS.bob : COLORS.mutedText}
            >
              v = {verify !== null ? verify : '–'}
            </text>
          </g>

          {/* Alice's classical bits */}
          <BitPill x={852} y={ROW.c0} value={c0} color={COLORS.alice} />
          <BitPill x={852} y={ROW.c1} value={c1} color={COLORS.alice} />

          {/* Rail labels */}
          <text
            x={10}
            y={ROW.q0 - 4}
            className="font-mono text-[11.5px] font-semibold"
            fill={COLORS.alice}
          >
            q0 · Alice
          </text>
          <text
            x={10}
            y={ROW.q0 + 10}
            className="font-mono text-[9.5px]"
            fill={COLORS.mutedText}
          >
            payload |ψ⟩
          </text>
          <text
            x={10}
            y={ROW.q1 - 4}
            className="font-mono text-[11.5px] font-semibold"
            fill={COLORS.alice}
          >
            q1 · Alice
          </text>
          <text
            x={10}
            y={ROW.q1 + 10}
            className="font-mono text-[9.5px]"
            fill={COLORS.mutedText}
          >
            Bell half
          </text>
          <text
            x={10}
            y={ROW.q2 - 4}
            className="font-mono text-[11.5px] font-semibold"
            fill={COLORS.bob}
          >
            q2 · Bob
          </text>
          <text
            x={10}
            y={ROW.q2 + 10}
            className="font-mono text-[9.5px]"
            fill={COLORS.mutedText}
          >
            receiver
          </text>
          <text
            x={10}
            y={ROW.c0 + 4}
            className="font-mono text-[10.5px] font-semibold"
            fill={COLORS.alice}
          >
            c0 · from q0
          </text>
          <text
            x={10}
            y={ROW.c1 + 4}
            className="font-mono text-[10.5px] font-semibold"
            fill={COLORS.alice}
          >
            c1 · from q1
          </text>
        </svg>
      </div>

      <div className="sr-only">
        <p>Gate sequence of the teleportation circuit:</p>
        <ol>
          <li>Stage 1: prepare the payload state on q0 with U(θ, φ).</li>
          <li>Stage 2: apply H to q1 and CX from q1 to q2 to share a Bell pair.</li>
          <li>Stage 3: apply CX from q0 to q1, then H to q0 for Bell-basis encoding.</li>
          <li>Stage 4: measure q0 into classical bit c0 and q1 into c1 mid-circuit.</li>
          <li>
            Stage 5: apply X to q2 when c1 equals 1, apply Z to q2 when c0 equals 1, apply U† to q2,
            then measure q2 into the verification bit v.
          </li>
        </ol>
      </div>
    </>
  )
}

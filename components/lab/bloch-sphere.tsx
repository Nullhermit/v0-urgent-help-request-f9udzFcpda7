'use client'

import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import { COLORS } from '@/lib/colors'
import type { Vec3 } from '@/lib/quantum/statevector'

interface BlochSphereProps {
  input: Vec3
  output: Vec3 | null
  autoRotate?: boolean
}

/** World coordinates: X to the right, Y up (Bloch +Z), Z toward the viewer (Bloch +Y). */
type Point = [number, number, number]

const VIEW_W = 420
const VIEW_H = 340
const CX = 210
const CY = 168
const R = 112

const ZERO: Vec3 = { x: 0, y: 0, z: 0 }
const MIN_PITCH = -1.2
const MAX_PITCH = 1.2

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t
}

/** Bloch (x, y, z) → world (x, z, y). */
const toWorld = (v: Vec3): Point => [v.x, v.z, v.y]

function rotatePoint(point: Point, yaw: number, pitch: number) {
  const [x, y, z] = point
  const cosYaw = Math.cos(yaw)
  const sinYaw = Math.sin(yaw)
  const x1 = x * cosYaw + z * sinYaw
  const z1 = -x * sinYaw + z * cosYaw
  const cosPitch = Math.cos(pitch)
  const sinPitch = Math.sin(pitch)
  const y2 = y * cosPitch - z1 * sinPitch
  const z2 = y * sinPitch + z1 * cosPitch
  return { sx: CX + x1 * R, sy: CY - y2 * R, depth: z2 }
}

/** Latitude / longitude wireframe on the unit sphere. */
function buildGridLines(segments = 48) {
  const lines: { points: Point[]; strong: boolean }[] = []

  for (let m = 0; m < 6; m++) {
    const azimuth = (m * Math.PI) / 6
    const points: Point[] = []
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2
      points.push([Math.sin(t) * Math.cos(azimuth), Math.cos(t), Math.sin(t) * Math.sin(azimuth)])
    }
    lines.push({ points, strong: m % 3 === 0 })
  }

  for (const latitude of [-60, -30, 0, 30, 60]) {
    const polar = ((90 - latitude) * Math.PI) / 180
    const r = Math.sin(polar)
    const y = Math.cos(polar)
    const points: Point[] = []
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2
      points.push([r * Math.cos(a), y, r * Math.sin(a)])
    }
    lines.push({ points, strong: latitude === 0 })
  }

  return lines
}

const GRID_LINES = buildGridLines()

function buildGridPaths(yaw: number, pitch: number) {
  const paths = { back: '', front: '', backStrong: '', frontStrong: '' }
  for (const line of GRID_LINES) {
    let previous = rotatePoint(line.points[0], yaw, pitch)
    for (let i = 1; i < line.points.length; i++) {
      const next = rotatePoint(line.points[i], yaw, pitch)
      const inFront = (previous.depth + next.depth) / 2 >= 0
      const key = inFront
        ? line.strong
          ? 'frontStrong'
          : 'front'
        : line.strong
          ? 'backStrong'
          : 'back'
      paths[key] += `M${previous.sx.toFixed(1)} ${previous.sy.toFixed(1)}L${next.sx.toFixed(1)} ${next.sy.toFixed(1)}`
      previous = next
    }
  }
  return paths
}

const AXIS_SEGMENTS: { key: string; a: Point; b: Point }[] = [
  { key: 'x', a: [-1.18, 0, 0], b: [1.18, 0, 0] },
  { key: 'y', a: [0, 0, -1.18], b: [0, 0, 1.18] },
  { key: 'z', a: [0, -1.18, 0], b: [0, 1.18, 0] },
]

const AXIS_LABELS: { key: string; text: string; point: Point; ket?: boolean }[] = [
  { key: 'z+', text: '|0⟩', point: [0, 1.27, 0], ket: true },
  { key: 'z-', text: '|1⟩', point: [0, -1.27, 0], ket: true },
  { key: 'x+', text: 'X', point: [1.27, 0, 0] },
  { key: 'y+', text: 'Y', point: [0, 0, 1.27] },
]

function Arrow({
  vec,
  color,
  yaw,
  pitch,
  weight,
  opacity,
}: {
  vec: Vec3
  color: string
  yaw: number
  pitch: number
  weight: number
  opacity: number
}) {
  const magnitude = Math.hypot(vec.x, vec.y, vec.z)
  if (magnitude < 0.035) return null

  const tip = rotatePoint(toWorld(vec), yaw, pitch)
  const dx = tip.sx - CX
  const dy = tip.sy - CY
  const length = Math.hypot(dx, dy)

  // Pointing straight at (or away from) the camera: draw a ring instead of a collapsed arrow.
  if (length < 16) {
    const facingViewer = tip.depth >= 0
    return (
      <g opacity={opacity}>
        <circle
          cx={tip.sx}
          cy={tip.sy}
          r={7 + weight}
          fill={facingViewer ? color : 'none'}
          fillOpacity={facingViewer ? 0.25 : 0}
          stroke={color}
          strokeWidth={2.2}
        />
        {facingViewer && <circle cx={tip.sx} cy={tip.sy} r={2.6} fill={color} />}
      </g>
    )
  }

  const ux = dx / length
  const uy = dy / length
  const px = -uy
  const py = ux
  const headLength = 12 + weight * 2.2
  const headHalfWidth = 4 + weight * 1.5
  const baseX = tip.sx - ux * headLength
  const baseY = tip.sy - uy * headLength
  const shaftX = tip.sx - ux * (headLength - 1)
  const shaftY = tip.sy - uy * (headLength - 1)

  return (
    <g opacity={opacity}>
      <line x1={CX} y1={CY} x2={shaftX} y2={shaftY} stroke={color} strokeWidth={weight} strokeLinecap="round" />
      <polygon
        points={`${tip.sx},${tip.sy} ${baseX + px * headHalfWidth},${baseY + py * headHalfWidth} ${baseX - px * headHalfWidth},${baseY - py * headHalfWidth}`}
        fill={color}
      />
      <circle cx={tip.sx} cy={tip.sy} r={2.4 + weight * 0.35} fill={color} />
    </g>
  )
}

interface AnimState {
  yaw: number
  pitch: number
  input: Vec3
  output: Vec3
}

export function BlochSphere({ input, output, autoRotate = true }: BlochSphereProps) {
  const [anim, setAnim] = useState<AnimState>(() => ({
    yaw: -0.52,
    pitch: 0.34,
    input: { ...input },
    output: output ? { ...output } : { ...ZERO },
  }))

  const animRef = useRef(anim)
  animRef.current = anim

  const propsRef = useRef({ input, output, autoRotate })
  propsRef.current = { input, output, autoRotate }

  const draggingRef = useRef(false)
  const dragPos = useRef({ x: 0, y: 0 })

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    let lastSpin = performance.now()

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const current = animRef.current
      const props = propsRef.current
      const targetOutput = props.output ?? ZERO
      const blend = 1 - Math.exp(-dt * 7)

      const nextInput = {
        x: lerp(current.input.x, props.input.x, blend),
        y: lerp(current.input.y, props.input.y, blend),
        z: lerp(current.input.z, props.input.z, blend),
      }
      const nextOutput = {
        x: lerp(current.output.x, targetOutput.x, blend),
        y: lerp(current.output.y, targetOutput.y, blend),
        z: lerp(current.output.z, targetOutput.z, blend),
      }

      // Auto-spin at ~30 fps so the SVG wireframe stays cheap to re-render.
      const shouldSpin = props.autoRotate && !draggingRef.current && now - lastSpin >= 33
      let nextYaw = current.yaw
      if (shouldSpin) {
        nextYaw = current.yaw + Math.min(0.1, (now - lastSpin) / 1000) * 0.28
        lastSpin = now
      }

      const delta =
        Math.abs(nextInput.x - current.input.x) +
        Math.abs(nextInput.y - current.input.y) +
        Math.abs(nextInput.z - current.input.z) +
        Math.abs(nextOutput.x - current.output.x) +
        Math.abs(nextOutput.y - current.output.y) +
        Math.abs(nextOutput.z - current.output.z) +
        Math.abs(nextYaw - current.yaw)

      if (delta > 0.0002) {
        const next: AnimState = {
          yaw: nextYaw,
          pitch: current.pitch,
          input: nextInput,
          output: nextOutput,
        }
        animRef.current = next
        setAnim(next)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const setRotation = (yaw: number, pitch: number) => {
    const next: AnimState = {
      ...animRef.current,
      yaw,
      pitch: Math.max(MIN_PITCH, Math.min(MAX_PITCH, pitch)),
    }
    animRef.current = next
    setAnim(next)
  }

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    draggingRef.current = true
    dragPos.current = { x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return
    const dx = event.clientX - dragPos.current.x
    const dy = event.clientY - dragPos.current.y
    dragPos.current = { x: event.clientX, y: event.clientY }
    setRotation(animRef.current.yaw + dx * 0.011, animRef.current.pitch + dy * 0.008)
  }

  const stopDragging = (event: ReactPointerEvent<SVGSVGElement>) => {
    draggingRef.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleKeyDown = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    const { yaw, pitch } = animRef.current
    if (event.key === 'ArrowLeft') setRotation(yaw - 0.14, pitch)
    else if (event.key === 'ArrowRight') setRotation(yaw + 0.14, pitch)
    else if (event.key === 'ArrowUp') setRotation(yaw, pitch + 0.1)
    else if (event.key === 'ArrowDown') setRotation(yaw, pitch - 0.1)
    else return
    event.preventDefault()
  }

  const { yaw, pitch } = anim
  const grid = buildGridPaths(yaw, pitch)
  const inputMagnitude = Math.hypot(anim.input.x, anim.input.y, anim.input.z)
  const outputMagnitude = Math.hypot(anim.output.x, anim.output.y, anim.output.z)

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
      role="img"
      tabIndex={0}
      aria-label={`Interactive Bloch sphere. Amber arrow: Alice's input state ${inputMagnitude > 0.05 ? 'visible' : 'at the origin'}. Cyan arrow: Bob's qubit ${outputMagnitude > 0.05 ? 'shown at its current Bloch vector' : 'not yet teleported'}. Drag or use the arrow keys to rotate.`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onKeyDown={handleKeyDown}
    >
      <defs>
        <radialGradient id="bloch-fill" cx="35%" cy="28%" r="82%">
          <stop offset="0%" stopColor={COLORS.bob} stopOpacity="0.13" />
          <stop offset="48%" stopColor={COLORS.bob} stopOpacity="0.04" />
          <stop offset="100%" stopColor={COLORS.bob} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* wireframe on the far side of the sphere */}
      <path d={grid.back} fill="none" stroke={COLORS.grid} strokeWidth={0.8} opacity={0.6} />
      <path d={grid.backStrong} fill="none" stroke={COLORS.gridStrong} strokeWidth={1} opacity={0.65} />

      <circle cx={CX} cy={CY} r={R} fill="url(#bloch-fill)" stroke={COLORS.gridStrong} strokeWidth={1.2} opacity={0.95} />

      {/* wireframe on the near side */}
      <path d={grid.front} fill="none" stroke={COLORS.grid} strokeWidth={0.85} opacity={0.95} />
      <path d={grid.frontStrong} fill="none" stroke={COLORS.gridStrong} strokeWidth={1.25} opacity={1} />

      {/* axes */}
      {AXIS_SEGMENTS.map((axis) => {
        const a = rotatePoint(axis.a, yaw, pitch)
        const b = rotatePoint(axis.b, yaw, pitch)
        return (
          <line
            key={axis.key}
            x1={a.sx}
            y1={a.sy}
            x2={b.sx}
            y2={b.sy}
            stroke={COLORS.slate}
            strokeWidth={1}
            opacity={0.5}
          />
        )
      })}

      <circle cx={CX} cy={CY} r={2} fill={COLORS.slate} opacity={0.7} />

      {/* amber halo = Alice's input, cyan = Bob's reconstructed state */}
      <Arrow vec={anim.input} color={COLORS.alice} yaw={yaw} pitch={pitch} weight={8} opacity={0.34} />
      <Arrow vec={anim.input} color={COLORS.alice} yaw={yaw} pitch={pitch} weight={3.4} opacity={0.95} />
      <Arrow vec={anim.output} color={COLORS.bob} yaw={yaw} pitch={pitch} weight={8.5} opacity={0.16} />
      <Arrow vec={anim.output} color={COLORS.bob} yaw={yaw} pitch={pitch} weight={3.2} opacity={1} />

      {/* axis labels, projected with the sphere */}
      {AXIS_LABELS.map((label) => {
        const position = rotatePoint(label.point, yaw, pitch)
        return (
          <text
            key={label.key}
            x={position.sx}
            y={position.sy}
            textAnchor="middle"
            dominantBaseline="middle"
            className="font-mono text-[10.5px]"
            fill={label.ket ? COLORS.text : COLORS.mutedText}
          >
            {label.text}
          </text>
        )
      })}
    </svg>
  )
}

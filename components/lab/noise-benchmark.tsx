'use client'

import { useMemo } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { COLORS } from '@/lib/colors'
import {
  CLASSICAL_LIMIT,
  computeNoiseBenchmark,
  type NoiseBenchmarkPoint,
} from '@/lib/quantum/teleportation'
import { Panel, PanelHeader } from './panel'

interface TooltipProps {
  active?: boolean
  label?: string | number
  payload?: { dataKey?: string | number; value?: number | string }[]
}

function NoiseTooltip({ active, label, payload }: TooltipProps) {
  if (!active || !payload?.length) return null
  const dynamic = payload.find((entry) => entry.dataKey === 'dynamic')?.value
  const deferred = payload.find((entry) => entry.dataKey === 'deferred')?.value
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 font-mono text-[11px] leading-relaxed shadow-xl">
      <p className="text-muted-foreground">two-qubit error p = {label}%</p>
      <p style={{ color: COLORS.bob }}>dynamic feed-forward · {Number(dynamic).toFixed(3)}</p>
      <p style={{ color: COLORS.slate }}>deferred measurement · {Number(deferred).toFixed(3)}</p>
    </div>
  )
}

/** Linear interpolation of the error rate where a curve falls through 2/3. */
function crossingPct(data: NoiseBenchmarkPoint[], key: 'dynamic' | 'deferred'): number | null {
  for (let i = 1; i < data.length; i++) {
    const previous = data[i - 1]
    const current = data[i]
    if (previous[key] >= CLASSICAL_LIMIT && current[key] < CLASSICAL_LIMIT) {
      const t = (previous[key] - CLASSICAL_LIMIT) / (previous[key] - current[key])
      return previous.errorPct + t * (current.errorPct - previous.errorPct)
    }
  }
  return null
}

function LegendSwatch({ color, dashed = false }: { color: string; dashed?: boolean }) {
  return (
    <svg width="18" height="8" aria-hidden className="shrink-0">
      <line
        x1="1"
        y1="4"
        x2="17"
        y2="4"
        stroke={color}
        strokeWidth="2"
        strokeDasharray={dashed ? '4 4' : undefined}
        strokeLinecap="round"
      />
    </svg>
  )
}

export function NoiseBenchmark() {
  const data = useMemo(() => computeNoiseBenchmark(), [])
  const dynamicCross = crossingPct(data, 'dynamic')
  const deferredCross = crossingPct(data, 'deferred')
  const lowPoint = data[1]

  const insight =
    dynamicCross !== null && deferredCross !== null && lowPoint
      ? `At 2% two-qubit error the channel still reconstructs |ψ⟩ with F ≈ ${lowPoint.dynamic.toFixed(2)} (dynamic) and F ≈ ${lowPoint.deferred.toFixed(2)} (deferred). Both curves only drop through the 2/3 classical ceiling past ≈ ${dynamicCross.toFixed(1)}% error for dynamic feed-forward and ≈ ${deferredCross.toFixed(1)}% for deferred measurement.`
      : 'Both circuits stay above the 2/3 classical limit across the entire noise sweep.'

  return (
    <Panel>
      <PanelHeader
        eyebrow="Noise audit · depolarizing gates + readout flips"
        title="Does teleportation survive hardware noise?"
      />

      <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-5 pb-3 font-mono text-[10px] text-muted-foreground">
        <li className="flex items-center gap-2">
          <LegendSwatch color={COLORS.bob} />
          Dynamic feed-forward (if_test)
        </li>
        <li className="flex items-center gap-2">
          <LegendSwatch color={COLORS.slate} />
          Deferred measurement (coherent CX + CZ)
        </li>
        <li className="flex items-center gap-2">
          <LegendSwatch color={COLORS.noise} dashed />
          Classical limit 2/3
        </li>
      </ul>

      <div className="chart-mono px-2 pb-1">
        <div
          className="h-[280px] w-full"
          role="img"
          aria-label={`Line chart of teleportation fidelity against two-qubit gate error from 0 to 20 percent. Dynamic feed-forward stays above the 2/3 classical limit until about ${dynamicCross !== null ? dynamicCross.toFixed(1) : '15'} percent error; deferred measurement until about ${deferredCross !== null ? deferredCross.toFixed(1) : '13'} percent. Exact values are listed in the table that follows.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 16, right: 26, bottom: 26, left: 2 }}>
              <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 6" vertical={false} />
              <XAxis
                dataKey="errorPct"
                tickFormatter={(value: number) => `${value}%`}
                tick={{ fill: COLORS.mutedText, fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: COLORS.gridStrong }}
                tickMargin={8}
                label={{
                  value: 'two-qubit gate error p (%)',
                  position: 'insideBottom',
                  offset: -16,
                  fill: COLORS.mutedText,
                  fontSize: 11,
                }}
              />
              <YAxis
                domain={[0.5, 1]}
                ticks={[0.5, 0.6, CLASSICAL_LIMIT, 0.8, 0.9, 1]}
                tickFormatter={(value: number) =>
                  Math.abs(value - CLASSICAL_LIMIT) < 0.005 ? '2/3' : value.toFixed(1)
                }
                tick={{ fill: COLORS.mutedText, fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: COLORS.gridStrong }}
                width={42}
              />
              <ReferenceLine y={CLASSICAL_LIMIT} stroke={COLORS.noise} strokeDasharray="5 5" />
              <Tooltip
                content={<NoiseTooltip />}
                cursor={{ stroke: COLORS.gridStrong, strokeDasharray: '3 4' }}
              />
              <Line
                type="monotone"
                dataKey="dynamic"
                name="Dynamic feed-forward"
                stroke={COLORS.bob}
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4, fill: COLORS.bob, strokeWidth: 0 }}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="deferred"
                name="Deferred measurement"
                stroke={COLORS.slate}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: COLORS.slate, strokeWidth: 0 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border-t border-border px-5 py-4">
        <p className="text-pretty text-[13px] leading-relaxed text-foreground">{insight}</p>
        <p className="mt-2 text-pretty text-[12px] leading-relaxed text-muted-foreground">
          Deferred measurement replaces the classical feed-forward with coherent CX and CZ gates, so
          it skips mid-circuit readout errors but pays for two extra two-qubit gates. Dynamic
          feed-forward keeps the two-qubit gate count minimal and trusts the classical link instead.
        </p>
        <p className="mt-2 font-mono text-[10px] leading-relaxed text-muted-foreground">
          Model: two-qubit depolarizing p on every CX/CZ · single-qubit p/2 on every 1q gate · readout
          flip p/2 on every measurement · 256 shots × 5 random payload states per point · seeded.
        </p>
      </div>

      <div className="sr-only">
        <table>
          <caption>Fidelity benchmark data</caption>
          <thead>
            <tr>
              <th scope="col">Two-qubit gate error (%)</th>
              <th scope="col">Dynamic feed-forward fidelity</th>
              <th scope="col">Deferred measurement fidelity</th>
            </tr>
          </thead>
          <tbody>
            {data.map((point) => (
              <tr key={point.errorPct}>
                <td>{point.errorPct}</td>
                <td>{point.dynamic.toFixed(3)}</td>
                <td>{point.deferred.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

'use client'

import { COLORS } from '@/lib/colors'
import { PROTOCOL_STAGES } from '@/lib/protocol-stages'

export function ProtocolStrip({
  activeStage,
  onSelect,
}: {
  activeStage: number | null
  onSelect: (stage: number) => void
}) {
  const active = activeStage === null ? null : PROTOCOL_STAGES[activeStage]
  const activeColor = active ? COLORS[active.role] : COLORS.bob

  return (
    <section aria-label="Protocol stages">
      <ol className="grid grid-cols-2 gap-2 md:grid-cols-5">
        {PROTOCOL_STAGES.map((stage, index) => {
          const isActive = activeStage === index
          const color = COLORS[stage.role]
          return (
            <li key={stage.id} className="last:col-span-2 md:last:col-span-1">
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelect(index)}
                className="h-full w-full rounded-xl border p-3 text-left transition-[border-color,background-color] duration-200"
                style={{
                  borderColor: isActive ? `${color}99` : COLORS.border,
                  backgroundColor: isActive ? `${color}14` : 'rgba(10, 17, 32, 0.62)',
                }}
              >
                <span
                  className="flex items-center justify-between font-mono text-[10px] tracking-[0.18em]"
                  style={{ color }}
                >
                  <span>{stage.number}</span>
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: color, opacity: isActive ? 1 : 0.45 }}
                    aria-hidden
                  />
                </span>
                <span className="mt-1.5 block text-[13px] font-medium leading-snug text-foreground">
                  {stage.name}
                </span>
                <span className="mt-1 block font-mono text-[10px] leading-relaxed text-muted-foreground">
                  {stage.gates}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="mt-2.5 rounded-xl border border-border bg-card/70 px-4 py-3">
        {active === null ? (
          <p className="font-mono text-[11px] leading-relaxed text-muted-foreground">
            Select a stage to light it up in the circuit — or press{' '}
            <span className="text-foreground">Teleport one shot</span> to run all five at once.
          </p>
        ) : (
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-4">
            <span
              className="shrink-0 font-mono text-[10px] uppercase tracking-[0.18em]"
              style={{ color: activeColor }}
            >
              Stage {active.number} · {active.name}
            </span>
            <div>
              <p className="text-pretty text-[13.5px] leading-relaxed text-foreground">
                {active.summary}
              </p>
              <p className="mt-0.5 text-pretty text-[12.5px] leading-relaxed text-muted-foreground">
                {active.why}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

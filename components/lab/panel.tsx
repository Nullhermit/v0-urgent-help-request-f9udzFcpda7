import type { ReactNode } from 'react'

export function Panel({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={`rounded-2xl border border-border bg-card shadow-[inset_0_1px_0_0_rgba(233,238,247,0.04)] ${className}`}
    >
      {children}
    </section>
  )
}

export function PanelHeader({
  eyebrow,
  title,
  accessory,
}: {
  eyebrow: string
  title: string
  accessory?: ReactNode
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-5 pb-3 pt-4">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          {eyebrow}
        </p>
        <h2 className="mt-0.5 text-[15px] font-medium tracking-tight text-foreground">
          {title}
        </h2>
      </div>
      {accessory}
    </header>
  )
}

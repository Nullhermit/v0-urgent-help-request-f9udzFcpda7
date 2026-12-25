import { Panel } from './panel'

const NOTES = [
  {
    color: '#3FD6C8',
    tag: 'Feed-forward',
    title: 'Which bit fires which gate',
    body: 'X is controlled by c1 (measured from q1) and Z by c0 (from q0). Swap them and |0⟩ and |1⟩ still teleport perfectly — but every superposition breaks. Select |+⟩ and run a shot to see it.',
  },
  {
    color: '#F2B14C',
    tag: 'Verification',
    title: 'Basis states hide phase bugs',
    body: 'Drop the Z correction entirely and |0⟩ and |1⟩ still verify 100%, because Z only flips relative phase. |+⟩ and |+i⟩ are the honest stress test for any teleportation circuit.',
  },
  {
    color: '#F0657A',
    tag: 'Causality',
    title: 'Alice’s bits are pure noise',
    body: 'Every outcome pair comes up ≈ 25% no matter what |ψ⟩ is. That uniformity is the no-signalling guarantee: Bob’s qubit is maximally mixed until the two classical bits arrive.',
  },
]

export function FieldNotes() {
  return (
    <section aria-label="Field notes" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          Field notes · pitfalls from the handbook
        </p>
        <h2 className="text-balance text-xl font-medium tracking-tight text-foreground">
          Three ways teleportation fools you
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {NOTES.map((note) => (
          <Panel key={note.title} className="flex flex-col p-5">
            <span
              className="font-mono text-[9.5px] uppercase tracking-[0.18em]"
              style={{ color: note.color }}
            >
              {note.tag}
            </span>
            <h3 className="mt-1.5 text-[15px] font-medium leading-snug tracking-tight text-foreground">
              {note.title}
            </h3>
            <p className="mt-2 text-pretty text-[12.5px] leading-relaxed text-muted-foreground">
              {note.body}
            </p>
          </Panel>
        ))}
      </div>

      <div className="rounded-2xl border border-dashed border-border px-5 py-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-baseline md:gap-5">
          <div className="shrink-0">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
              Extension challenge
            </p>
            <h3 className="mt-0.5 text-[14px] font-medium tracking-tight text-foreground">
              Entanglement swapping → quantum repeater
            </h3>
          </div>
          <p className="text-pretty text-[12.5px] leading-relaxed text-muted-foreground">
            Grow the circuit to four qubits: prepare Bell pairs on (q0, q1) and (q2, q3), Bell-measure
            the middle pair (q1, q2), and feed the corrections forward to q3. Now q0 and q3 are
            entangled even though they never interacted — the primitive behind long-range quantum
            networks and modular processors.
          </p>
        </div>
      </div>
    </section>
  )
}

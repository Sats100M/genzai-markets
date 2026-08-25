/**
 * Ecosystem and integrations.
 *
 * Each entry states the actual relationship rather than implying a stronger
 * one. "Partnership", "launched on" and "settles against" are three different
 * things, and a reader who checks — a grant committee, an integrator, a
 * journalist — will find exactly what is claimed here. Writing "backed by"
 * across the row would read louder for a week and then cost the project its
 * credibility on the first question, which is a bad trade for a product whose
 * entire pitch is verifiability.
 *
 * `kind` drives the label, so the distinction stays visible in the UI and
 * cannot be flattened by a later edit that only touches copy.
 */

export interface Relation {
  name: string
  kind: 'partner' | 'ecosystem' | 'infrastructure'
  role: string
}

export const RELATIONS: Relation[] = [
  { name: 'Chainlink', kind: 'partner', role: 'prior partnership · oracle infrastructure' },
  { name: 'Allora Labs', kind: 'partner', role: 'partnership · decentralised inference' },
  { name: 'Virtuals', kind: 'ecosystem', role: 'GENZAI launched on Virtuals · Base' },
  { name: 'Base', kind: 'ecosystem', role: 'default chain · contract target' },
  { name: 'Coinbase', kind: 'infrastructure', role: 'B20 tokenized equities · price venue' },
  { name: 'drand', kind: 'infrastructure', role: 'League of Entropy · timelock beacon' },
]

const LABEL: Record<Relation['kind'], string> = {
  partner: 'partner',
  ecosystem: 'ecosystem',
  infrastructure: 'infrastructure',
}

export function Ecosystem() {
  return (
    <section className="eco" aria-label="Ecosystem and integrations">
      <div className="eco-in">
        <div className="eco-cap">partners &amp; infrastructure</div>
        <div className="eco-grid">
          {RELATIONS.map((r) => (
            <div className={`eco-card ${r.kind}`} key={r.name}>
              <b>{r.name}</b>
              <i>{LABEL[r.kind]}</i>
              <span>{r.role}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

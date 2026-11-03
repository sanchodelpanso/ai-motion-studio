import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { Cell, Chips, Section } from './Sections.tsx';
import { pointsOf, type ExplanationBrief } from './types.ts';

/** A list of points in a cell, as chips; `empty` when there are none. */
function Points({ label, hint, items, empty }: { label: string; hint?: string; items: ReactNode[]; empty?: string }) {
  return <Cell label={label} tip={hint} empty={empty}>{items.length ? <Chips items={items} label={label} /> : undefined}</Cell>;
}

/** One value in a cell, boxed like a chip. */
function Value({ label, hint, children }: { label: string; hint?: string; children?: ReactNode }) {
  return <Cell label={label} tip={hint}>{children ? <div className="brief-value">{children}</div> : undefined}</Cell>;
}

function OriginalBrief({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const long = text.length > 360 || text.split('\n').length > 6;
  const excerpt = text.trim().replace(/\s+/g, ' ');
  const preview = excerpt.length > 360 ? `${excerpt.slice(0, 360).replace(/\s+\S*$/, '')}…` : excerpt;
  return <div className="brief-value">
    {long && !expanded && <p className="brief-preview">{preview}</p>}
    <div id={id} className="brief-original-text" hidden={long && !expanded}>{text}</div>
    {long && <button type="button" className="brief-expand" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
      {expanded ? <ChevronDown className="glyph" /> : <ChevronRight className="glyph" />}{tr(expanded ? 'Collapse brief' : 'Read full brief')}
    </button>}
  </div>;
}

/** The brief as numbered sections; `explanation` is the plan's own section, shown before the optional rest. */
export default function PlanBrief({ brief: b, lede, explanation }: { brief: ExplanationBrief; lede?: string; explanation?: ReactNode }) {
  return <div className="plan-brief new-main sections">
    <Section n={1} title="What does the video explain?" tip="The brief as the creator wrote it: the topic and anything pasted with it">
      <OriginalBrief text={b.topic} />
    </Section>

    <Section n={2} title="Who it is for" tip="One audience per video: what they know, what is new to them and why they watch">
      <div className="points-grid four">
        <Points label="Audience" hint="Who watches" items={[(b.audience?.name ?? 'anyone')]} />
        <Points label="They know" hint="Taken as known" items={(b.audience?.knows ?? [])} />
        <Points label="New to them" hint="Introduced before it is relied on" items={(b.audience?.newTo ?? [])} />
        <Points label="About them" hint="Who they are, why they watch" items={pointsOf(b.audience?.notes)} />
      </div>
    </Section>

    <Section n={3} title="What the plan must get right" tip="What every revision of the plan is reviewed against">
      <div className="points-grid">
        <Points label="Objective" hint="What the viewer can explain afterwards" items={pointsOf(b.objective)} empty="Left to the plan: see the promise to the viewer." />
        <Points label="Misconceptions to correct" hint="Each gets a review finding" items={b.misconceptions ?? []} />
        <Points label="Facts the plan must agree with" hint="✓ checked, otherwise supplied" items={(b.facts ?? []).map(f => <>
          {f.status === 'checked' && <span className="brief-checked" title={tr('Checked')}>✓ </span>}
          {f.statement}{f.source && <span className="chip-source"> · {f.source}</span>}
        </>)} />
        <Points label="Leave out" hint="Not covered" items={b.leaveOut ?? []} />
      </div>
    </Section>

    {explanation}

    <Section n={explanation ? 5 : 4} title="The rest" tip="Optional parts of the brief, and the promise the plan wrote from it">
      <div className="points-grid">
        <Value label="Hook" hint="How the video opens: a supplied question or moment, one only if it helps, or none">{b.hook?.mode === 'none' ? tr('None') : b.hook?.mode === 'supplied' ? b.hook.text : tr('If it helps')}</Value>
        <Points label="Builds on" hint="Earlier videos whose objectives the viewer already has" items={b.buildsOn ?? []} />
        <Value label="Check question" hint="Asked of the plan at review">
          {b.check ? <>
            {b.check.question}
            {b.check.reasoning && <details className="brief-details"><summary>{tr('Its expected reasoning')}</summary><p>{b.check.reasoning}</p></details>}
          </> : undefined}
        </Value>
        <Value label="Promise to the viewer" hint="Written by the plan: what the viewer will be able to do afterwards, and who the video is for">{lede || undefined}</Value>
      </div>
    </Section>
  </div>;
}

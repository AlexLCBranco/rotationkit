// The small "?" next to a term (RK-9): a real link to "How to read this", opened at that term's section.
// A click never reaches the row, header cell or label it sits in.

import { PAGE_LINK } from '../app/kit.ts';
import { HELP_SECTIONS, helpHref, type HelpSection } from '../app/help.ts';
import { HINTS } from '../app/hints.ts';
import { usePhone } from '../app/phone.ts';

/** `says` (RK-62, private site): its hover says these words, not only the term's question (a phone: a tap says them). */
export function HelpLink({ section, says }: { section: HelpSection; says?: string | undefined }) {
  const phone = usePhone();
  if (says && phone) return <TipQ text={says} />;
  const tip = says ?? HELP_SECTIONS.find(([id]) => id === section)![2];
  return (
    <a className="help-q" {...PAGE_LINK} href={helpHref(section)} title={tip} aria-label={`${tip} Opens "How to read this".`} onClick={(e) => e.stopPropagation()} data-testid="help-link" data-section={section}>
      ?
    </a>
  );
}

/** A small "?" that says its words on hover (a tap on a phone, TapTips); it opens nothing, also inside a fold's name or a label. */
export function TipQ({ text, testId }: { text: string; testId?: string }) {
  return (
    <span className="help-q" role="note" tabIndex={0} title={text} aria-label={text} data-click={HINTS ? '' : undefined} data-capture-exclude="true" data-testid={testId}>
      ?
    </span>
  );
}

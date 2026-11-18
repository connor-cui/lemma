// ExternalLink (§5.3 rule 3, §9.9 item 14): plain <a> with rel="noopener noreferrer", a new tab, and
// "opens another site" in its accessible name. We never fetch, frame or prefetch these pages.
import type { ComponentChildren } from 'preact';

interface Props {
  href: string;
  children: ComponentChildren;
  /** Also show the note visibly (exam-level links on the reading-source control). */
  visibleNote?: boolean;
  class?: string;
}

export default function ExternalLink({ href, children, visibleNote = false, class: cls }: Props) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" class={cls ?? 'ext'} data-external="true">
      {children}
      {visibleNote ? (
        <span class="ext-note"> (opens another site)</span>
      ) : (
        <span class="visually-hidden"> (opens another site)</span>
      )}
    </a>
  );
}

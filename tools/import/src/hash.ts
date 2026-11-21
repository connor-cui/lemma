// The statement hash shared by content:build and the importers (M2 duplicate detection).

import { createHash } from 'node:crypto';

/**
 * Statement and choice text with diagram anchors removed and whitespace collapsed, plus the
 * figures' sha256s, so two problems with the same words but different figures never count as one.
 */
export function statementHashOf(
  fields: readonly (readonly [string, string])[],
  figures: readonly string[],
): string {
  const text = fields
    .map(
      ([name, src]) =>
        `${name}:${src
          .replace(/\{\{diagram:\d+\}\}/g, '')
          .replace(/\s+/g, ' ')
          .trim()}`,
    )
    .join('\n');
  return createHash('sha256')
    .update(`${text}\n${[...figures].sort().join(',')}`)
    .digest('hex')
    .slice(0, 16);
}

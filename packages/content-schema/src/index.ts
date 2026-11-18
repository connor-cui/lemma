import { parse as parseYamlText } from 'yaml';
import type { z } from 'zod';

export * from './eras';
export * from './schemas';

export class ContentSchemaError extends Error {
  constructor(
    readonly file: string,
    readonly issues: string[],
  ) {
    super(`${file}: ${issues.join('; ')}`);
    this.name = 'ContentSchemaError';
  }
}

/** Parses YAML safely: no custom tags, unique keys, bounded alias expansion (content is untrusted). */
export function parseYaml(text: string, file = '<input>'): unknown {
  try {
    return parseYamlText(text, { schema: 'core', uniqueKeys: true, maxAliasCount: 50, prettyErrors: true });
  } catch (e) {
    throw new ContentSchemaError(file, [(e as Error).message]);
  }
}

/** Validates `data` with `schema`, throwing a ContentSchemaError listing every issue with its path. */
export function validate<S extends z.ZodType>(schema: S, data: unknown, file = '<input>'): z.infer<S> {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  throw new ContentSchemaError(
    file,
    r.error.issues.map((i) => `${i.path.length ? i.path.join('.') : '(root)'}: ${i.message}`),
  );
}

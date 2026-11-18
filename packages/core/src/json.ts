// Strict JSON helpers for request bodies (GRD-B-12).

/**
 * The first object key that appears twice in the same object of JSON `text`, or null when there is
 * none (or the text is not JSON enough to tell; `JSON.parse` reports that). `JSON.parse` keeps the
 * last copy of a duplicated key, so `{"reveal":false,"reveal":true}` means `reveal: true` while a log
 * or WAF reading the first copy sees `false`. Callers reject such a body before parsing it.
 * Linear time and iterative (no recursion), so a deep or long body can't overflow the stack.
 */
export function duplicateJsonKey(text: string): string | null {
  // One entry per open container: the keys seen so far for an object, null for an array.
  const stack: (Set<string> | null)[] = [];
  let expectKey = false;
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
      const top = stack[stack.length - 1];
      if (expectKey && top) {
        let key: string;
        try {
          key = JSON.parse(text.slice(i, j + 1)) as string;
        } catch {
          return null;
        }
        if (top.has(key)) return key;
        top.add(key);
        expectKey = false;
      }
      i = j + 1;
      continue;
    }
    if (c === '{') {
      stack.push(new Set());
      expectKey = true;
    } else if (c === '[') {
      stack.push(null);
      expectKey = false;
    } else if (c === '}' || c === ']') {
      stack.pop();
      expectKey = false;
    } else if (c === ',') {
      expectKey = stack[stack.length - 1] instanceof Set;
    } else if (c === ':') {
      expectKey = false;
    }
    i++;
  }
  return null;
}

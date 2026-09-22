/**
 * Parse the complete prefix of a JSON document that is still streaming in: everything up to the
 * last closed object or array, with the open containers closed. Lets the preview build the model
 * part by part while tokens arrive.
 */
export function parsePartial(text: string): unknown {
  const start = text.indexOf('{');
  if (start < 0) return undefined;
  const stack: string[] = [];
  const cuts: { end: number; closers: string }[] = [];
  let inString = false, escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') stack.push('}');
    else if (ch === '[') stack.push(']');
    else if (ch === '}' || ch === ']') {
      stack.pop();
      if (!stack.length) return tryParse(text.slice(start, i + 1));
      cuts.push({ end: i + 1, closers: [...stack].reverse().join('') });
    }
  }
  for (let k = cuts.length - 1; k >= Math.max(0, cuts.length - 12); k--) {
    const value = tryParse(text.slice(start, cuts[k].end) + cuts[k].closers);
    if (value !== undefined) return value;
  }
  return undefined;
}

function tryParse(s: string): unknown {
  try { return JSON.parse(s); } catch { return undefined; }
}

/** A finished reply: the JSON itself, or the first JSON object inside surrounding text or a code fence. */
export function parseReply(text: string): unknown {
  const direct = tryParse(text.trim());
  if (direct !== undefined) return direct;
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  if (fenced) { const v = tryParse(fenced[1]); if (v !== undefined) return v; }
  const start = text.indexOf('{'), end = text.lastIndexOf('}');
  return start >= 0 && end > start ? tryParse(text.slice(start, end + 1)) : undefined;
}

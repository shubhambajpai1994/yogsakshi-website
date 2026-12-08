/**
 * Renders CMS `**bold**` / `*italic*` marks as <strong>/<em> (never dangerouslySetInnerHTML).
 * Same tokenizer as the live RenderMarks chunk: unmatched markers stay literal.
 * OWNER: Public-frontend dev.
 */
type Token = { kind: 'text' | 'bold' | 'italic'; text: string };

function push(tokens: Token[], kind: Token['kind'], text: string) {
  const last = tokens[tokens.length - 1];
  if (kind === 'text' && last && last.kind === 'text') last.text += text;
  else tokens.push({ kind, text });
}

export function tokenizeMarks(input: unknown): Token[] {
  const s = typeof input === 'string' ? input : '';
  const tokens: Token[] = [];
  let i = 0;
  while (i < s.length) {
    if (s.startsWith('**', i)) {
      const end = s.indexOf('**', i + 2);
      if (end > i + 2) {
        push(tokens, 'bold', s.slice(i + 2, end));
        i = end + 2;
      } else {
        push(tokens, 'text', '**');
        i += 2;
      }
    } else if (s[i] === '*') {
      const end = s.indexOf('*', i + 1);
      if (end > i + 1) {
        push(tokens, 'italic', s.slice(i + 1, end));
        i = end + 1;
      } else {
        push(tokens, 'text', '*');
        i += 1;
      }
    } else {
      const next = s.indexOf('*', i);
      const end = next === -1 ? s.length : next;
      push(tokens, 'text', s.slice(i, end));
      i = end;
    }
  }
  return tokens;
}

export default function RenderMarks({
  text,
  strongClassName,
  emClassName,
}: {
  text: string;
  strongClassName?: string;
  emClassName?: string;
}) {
  return (
    <>
      {tokenizeMarks(text).map((t, i) =>
        t.kind === 'bold' ? (
          <strong key={i} className={strongClassName}>
            {t.text}
          </strong>
        ) : t.kind === 'italic' ? (
          <em key={i} className={emClassName}>
            {t.text}
          </em>
        ) : (
          t.text
        ),
      )}
    </>
  );
}

// Text form of a node for the editing session (server/edit-session.js).
//
// A category file is its description, nothing else. A deck file is its description, then one
// section per card, in order:
//
//   Optional description of the deck.
//
//   ## Card 12            <- the card id; "## Card new" adds a card
//
//   ### Question
//
//   What is $\int_0^1 x\,dx$?
//
//   ### Short answer
//
//   $\frac12$
//
//   ### Explanation
//
//   (may be empty)
//
// The three "###" headings are required in every card, in this order. Field values are trimmed.

export const CARD_HEADING = /^## Card (\d+|new)[ \t]*$/;
const FIELD_HEADINGS = [
  ['question', '### Question'],
  ['short_answer', '### Short answer'],
  ['explanation', '### Explanation'],
];

export function serializeNode(node, cards = []) {
  const parts = [];
  if (node.description) parts.push(node.description.trimEnd());
  if (node.kind === 'deck') {
    for (const c of cards) {
      parts.push([
        `## Card ${c.id}`,
        ...FIELD_HEADINGS.flatMap(([f, h]) => [h, c[f]?.trim() || null]).filter((x) => x !== null),
      ].join('\n\n'));
    }
  }
  return parts.length ? `${parts.join('\n\n')}\n` : '';
}

/**
 * Parse a node file. Returns { description, cards: [{id|null, question, short_answer,
 * explanation}], errors: [string] }. kind 'category' accepts no card sections.
 */
export function parseNodeFile(text, kind) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const errors = [];
  const headIdx = [];
  let fence = null;
  lines.forEach((l, i) => {
    const f = /^(```+|~~~+)/.exec(l);
    if (f) {
      if (!fence) fence = f[1];
      else if (l.startsWith(fence)) fence = null;
    }
    if (!fence && CARD_HEADING.test(l)) headIdx.push(i);
  });
  const description = lines.slice(0, headIdx[0] ?? lines.length).join('\n').trim();
  if (kind !== 'deck') {
    if (headIdx.length) errors.push(`line ${headIdx[0] + 1}: a category holds no cards ("## Card" headings)`);
    return { description, cards: [], errors };
  }
  const cards = headIdx.map((start, k) => {
    const end = headIdx[k + 1] ?? lines.length;
    const id = CARD_HEADING.exec(lines[start])[1];
    const body = lines.slice(start + 1, end);
    const where = `card at line ${start + 1} (## Card ${id})`;
    const card = { id: id === 'new' ? null : Number(id), line: start + 1 };
    const pos = FIELD_HEADINGS.map(([, h]) => body.findIndex((l) => l.trimEnd() === h));
    const dup = FIELD_HEADINGS.filter(([, h]) => body.filter((l) => l.trimEnd() === h).length > 1);
    if (pos.some((p) => p < 0) || dup.length || !(pos[0] < pos[1] && pos[1] < pos[2])) {
      errors.push(`${where}: needs the headings "### Question", "### Short answer" and "### Explanation", once each, in this order`);
      return card;
    }
    if (body.slice(0, pos[0]).some((l) => l.trim())) errors.push(`${where}: text before "### Question"`);
    FIELD_HEADINGS.forEach(([f], j) => {
      card[f] = body.slice(pos[j] + 1, pos[j + 1] ?? body.length).join('\n').trim();
    });
    return card;
  });
  return { description, cards, errors };
}

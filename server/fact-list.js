// The list of the facts of a chapter (a Markdown file), and its comparison with
// the verbatim facts of the tree. Used by bin/facts.
//
// The list has one fact per line, `- **F4-001** text`, or per table row, `| **F4-239** | herb | effect |`
// (stored as "herb: effect"). The marks that the list adds after the text are not part of the fact:
//   [5], [13–15]              references of the source
//   ⚠                         doubtful wording
// "(implied)" and "(opinion)" are kept: they say how the source states the fact. The lines marked
// "(correction of F4-nnn)" are not in the source: they are left out.

export function parseFactList(markdown) {
  const facts = [];
  const corrections = [];
  for (const line of markdown.split('\n')) {
    let code;
    let text;
    const item = /^- \*\*([A-Z]+\d+-\d+)\*\*\s+(.*)$/.exec(line);
    const row = /^\|\s*\*\*([A-Z]+\d+-\d+)\*\*\s*\|(.*)\|\s*$/.exec(line);
    if (item) [, code, text] = item;
    else if (row) { code = row[1]; text = row[2].split('|').map((c) => c.trim()).join(': '); } else continue;
    if (/\(correction of [A-Z]+\d+-\d+\)/.test(text)) { corrections.push(code); continue; }
    text = text.replace(/\s*(\[\d[\d\s,–-]*\]|⚠)/g, '').trim();
    facts.push({ code, text });
  }
  const seen = new Set();
  for (const f of facts) {
    if (seen.has(f.code)) throw new Error(`${f.code} is twice in the list`);
    seen.add(f.code);
  }
  return { facts, corrections };
}

/** Compare a list with the facts of the source no. `source` in the tree. */
export function compareFacts(fc, source, list) {
  const stored = new Map(fc.findFacts('', { limit: 1e6 }).facts.filter((f) => f.source_id === source).map((f) => [f.code, f]));
  const listed = new Set(list.map((f) => f.code));
  return {
    listed: list.length,
    stored: stored.size,
    missing: list.filter((f) => !stored.has(f.code)).map((f) => f.code),
    different: list.filter((f) => stored.has(f.code) && stored.get(f.code).text !== f.text)
      .map((f) => ({ code: f.code, list: f.text, tree: stored.get(f.code).text })),
    not_in_list: [...stored.keys()].filter((c) => !listed.has(c)),
    on_no_card: [...stored.values()].filter((f) => !f.cards.length).map((f) => f.code),
  };
}

/** The facts of the source no. `source` in the tree as Markdown: each fact, then the cards that carry it. */
export function factReport(fc, source) {
  const facts = fc.findFacts('', { limit: 1e6 }).facts.filter((f) => f.source_id === source);
  const out = [`# Verbatim facts from ${fc.factSourceNames().get(source) ?? `source no. ${source}`}`, '',
    `${facts.length} facts, ${facts.filter((f) => f.cards.length).length} of them on cards.`, ''];
  const line = (s) => s.replace(/\s+/g, ' ').trim();
  for (const f of facts) {
    out.push(`## ${f.code}`, '', `> ${line(f.text)}`, '');
    if (f.assessment) out.push(`Assessment: ${line(f.assessment)}`, '');
    if (!f.cards.length) out.push('- **on no card**');
    for (const c of f.cards) {
      const card = fc.db.prepare(`SELECT question, short_answer,
        EXISTS (SELECT 1 FROM card_fact_check WHERE card_id = cards.id) AS checked FROM cards WHERE id = ?`).get(c.card_id);
      out.push(`- card ${c.card_id}, deck ${c.deck_id} (${c.deck})${card.checked ? ', fact-checked' : ''}`,
        `  - ${line(card.question)}`, `  - ${line(card.short_answer)}`);
    }
    out.push('');
  }
  return out.join('\n');
}

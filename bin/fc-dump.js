#!/usr/bin/env node
// Text form of a flashcards database, for readable git diffs (see "Readable diffs" in README.md):
//   bin/fc-dump <file.db>          (node bin/fc-dump.js <file.db>, or - to read it on stdin)
// Opens the file read-only and prints every node and card as Markdown, in tree order.
import fs from 'node:fs';
import Database from 'better-sqlite3';

const file = process.argv[2];
if (!file) {
  console.error('usage: fc-dump.js <file.db>');
  process.exit(2);
}
let db;
try {
  db = file === '-' ? new Database(fs.readFileSync(0)) : new Database(file, { readonly: true, fileMustExist: true });
  db.prepare('SELECT 1 FROM nodes LIMIT 1').get();
} catch (e) {
  console.log(`(not a flashcards database: ${e.message})`);
  process.exit(0);
}
const kids = db.prepare('SELECT * FROM nodes WHERE parent_id IS ? ORDER BY position, id');
const tags = db.prepare('SELECT tag FROM node_tags WHERE node_id = ? ORDER BY tag').pluck();
const links = db.prepare('SELECT to_id, note FROM links WHERE from_id = ? ORDER BY to_id');
const cards = db.prepare('SELECT * FROM cards WHERE deck_id = ? ORDER BY position, id');
const out = [];
const indent = (s) => s.replace(/\n/g, '\n     ');
const walk = (parentId, depth) => {
  for (const n of kids.all(parentId)) {
    out.push(`${'#'.repeat(Math.min(depth + 1, 6))} [${n.id}] ${n.title} (${n.kind}, ${n.lang})`);
    const t = tags.all(n.id);
    if (t.length) out.push(`tags: ${t.join(', ')}`);
    for (const l of links.all(n.id)) out.push(`link -> ${l.to_id}${l.note ? `: ${l.note}` : ''}`);
    if (n.description) out.push('', n.description);
    for (const c of cards.all(n.id)) {
      out.push('', `- card ${c.id}`, `  Q: ${indent(c.question)}`, `  A: ${indent(c.short_answer)}`);
      if (c.question_text_custom) out.push(`  T: ${indent(c.question_text)}`);
      if (c.explanation) out.push(`  E: ${indent(c.explanation)}`);
    }
    out.push('');
    walk(n.id, depth + 1);
  }
};
walk(null, 0);
console.log(out.join('\n'));

// Content-editing session: dump nodes to files, edit them with file tools, then commit them all
// at once.
//
//   start  -> clears the edit folder and opens a session
//   dump   -> writes <id>.md for each requested node (format: server/deck-file.js)
//   (edit the .md files in place: change card texts, reorder cards, move a card section from
//    one deck file to another, add "## Card new" sections, delete card sections)
//   status -> what is dumped / modified / invalid
//   close  -> validates every file, writes the changes in one transaction, then clears the folder
//             (or, with discard, just clears it)
//
// All state lives in the folder (fc.editDir: data/edit/ next to the DB, or FC_EDIT_DIR), so the
// MCP server and the fc CLI share the same session.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { cardFieldProblems, FcError, MAX_CARDS, MAX_DESCRIPTION } from './db.js';
import { parseNodeFile, serializeNode } from './deck-file.js';

const MANIFEST = '.session.json';
const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');

function dirOf(fc) {
  if (!fc.editDir) throw new FcError('EDIT_NO_DIR', 'no edit folder configured (set FC_EDIT_DIR)');
  return fc.editDir;
}

function readManifest(dir) {
  const f = path.join(dir, MANIFEST);
  if (!fs.existsSync(f)) throw new FcError('EDIT_NO_SESSION', 'no editing session is open: run edit_start first');
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

const writeManifest = (dir, m) => fs.writeFileSync(path.join(dir, MANIFEST), JSON.stringify(m, null, 2));

/** Remove the session files (only *.md and the manifest: the folder is never wiped recursively). */
function clear(dir) {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir)) {
    if (f === MANIFEST || f.endsWith('.md')) fs.rmSync(path.join(dir, f), { force: true });
  }
}

/** The node as it is in the database now, in file form. */
function currentText(fc, id) {
  const row = fc.db.prepare('SELECT id, kind, description FROM nodes WHERE id = ?').get(id);
  if (!row) return null;
  return serializeNode(row, row.kind === 'deck' ? fc.cardsOf(id) : []);
}

/** Per-file state of the session, with each file parsed. */
function scan(dir, manifest) {
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')) : [];
  const unknown = files.filter((f) => !(f.replace(/\.md$/, '') in manifest.nodes));
  const nodes = Object.entries(manifest.nodes).map(([id, n]) => {
    const file = path.join(dir, `${id}.md`);
    const exists = fs.existsSync(file);
    const text = exists ? fs.readFileSync(file, 'utf8') : null;
    const parsed = exists ? parseNodeFile(text, n.kind) : null;
    const problems = parsed ? [...parsed.errors] : [];
    if (parsed && parsed.description.length > MAX_DESCRIPTION) {
      problems.push(`description is ${parsed.description.length} characters, the maximum is ${MAX_DESCRIPTION}`);
    }
    for (const c of parsed?.cards ?? []) {
      if (c.question === undefined) continue; // heading error, already reported
      for (const p of cardFieldProblems(c)) problems.push(`card at line ${c.line} (## Card ${c.id ?? 'new'}): ${p.message}`);
    }
    return {
      id: Number(id),
      title: n.title,
      kind: n.kind,
      file,
      exists,
      parsed,
      modified: exists && hash(text) !== n.file_hash,
      card_count: parsed && n.kind === 'deck' ? parsed.cards.length : undefined,
      problems,
    };
  });
  return { nodes, unknown };
}

const publicState = ({ parsed, ...rest }) => rest;

/** Ids of the nodes dumped in the open editing session ([] if there is no session). */
export function dumpedIds(fc) {
  if (!fc.editDir || !fs.existsSync(path.join(fc.editDir, MANIFEST))) return [];
  return Object.keys(readManifest(fc.editDir).nodes).map(Number);
}

export function editStart(fc, { discard = false } = {}) {
  const dir = dirOf(fc);
  if (fs.existsSync(path.join(dir, MANIFEST)) && !discard) {
    const pending = scan(dir, readManifest(dir)).nodes.filter((n) => n.modified).map((n) => n.id);
    if (pending.length) {
      throw new FcError('EDIT_SESSION_OPEN',
        `the open session has uncommitted edits (nodes ${pending.join(', ')}): ` +
        'commit them with edit_close, or pass discard: true to drop them');
    }
  }
  fs.mkdirSync(dir, { recursive: true });
  clear(dir);
  writeManifest(dir, { started_at: new Date().toISOString(), nodes: {} });
  return { dir, started: true };
}

export function editDump(fc, ids) {
  const dir = dirOf(fc);
  const manifest = readManifest(dir);
  const state = new Map(scan(dir, manifest).nodes.map((n) => [n.id, n]));
  const rows = ids.map((id) => fc._row(id)); // NOT_FOUND before writing anything
  const out = [];
  for (const row of rows) {
    const file = path.join(dir, `${row.id}.md`);
    if (state.get(row.id)?.modified) {
      out.push({ id: row.id, title: row.title, kind: row.kind, file, already_dumped: true, modified: true });
      continue; // never overwrite edits in progress
    }
    const cards = row.kind === 'deck' ? fc.cardsOf(row.id) : [];
    const text = serializeNode(row, cards);
    fs.writeFileSync(file, text);
    manifest.nodes[row.id] = { title: row.title, kind: row.kind, file_hash: hash(text), card_ids: cards.map((c) => c.id) };
    out.push({ id: row.id, title: row.title, kind: row.kind, file, ...(row.kind === 'deck' ? { card_count: cards.length } : {}) });
  }
  writeManifest(dir, manifest);
  return out;
}

export function editStatus(fc) {
  const dir = dirOf(fc);
  const manifest = readManifest(dir);
  const { nodes, unknown } = scan(dir, manifest);
  return { dir, started_at: manifest.started_at, nodes: nodes.map(publicState), unknown_files: unknown };
}

export function editClose(fc, { discard = false, allowDelete = false, reason } = {}) {
  const dir = dirOf(fc);
  const manifest = readManifest(dir);
  if (discard) {
    clear(dir);
    return { closed: true, discarded: Object.keys(manifest.nodes).map(Number), updated: [] };
  }
  const { nodes, unknown } = scan(dir, manifest);

  // validate everything first: nothing is written unless every file is fine
  const problems = [];
  if (unknown.length) problems.push(`files not dumped by this session: ${unknown.join(', ')}`);
  for (const n of nodes) {
    if (!n.exists) { problems.push(`node ${n.id}: ${n.id}.md was deleted (restore it, or close with discard)`); continue; }
    for (const p of n.problems) problems.push(`node ${n.id}: ${p}`);
  }
  const modified = nodes.filter((n) => n.modified);
  for (const n of modified) {
    const now = currentText(fc, n.id);
    if (now === null) problems.push(`node ${n.id} no longer exists in the database`);
    else if (hash(now) !== manifest.nodes[n.id].file_hash) {
      problems.push(`node ${n.id} was changed in the database since it was dumped: ` +
        'dump it again in a new session and redo the edits');
    }
  }

  // where every card ends up
  const owner = new Map(); // card id -> original deck id, for the cards of the dumped decks
  for (const [id, n] of Object.entries(manifest.nodes)) for (const c of n.card_ids ?? []) owner.set(c, Number(id));
  const placed = new Map(); // card id -> deck id of the file it is in now
  for (const n of nodes.filter((x) => x.exists && x.kind === 'deck')) {
    for (const c of n.parsed.cards) {
      if (c.id == null) continue;
      if (placed.has(c.id)) problems.push(`card ${c.id} appears twice (in ${placed.get(c.id)}.md and ${n.id}.md)`);
      else if (!owner.has(c.id)) {
        problems.push(`node ${n.id}: card ${c.id} is not a card of a dumped deck: dump its deck too, or write "## Card new"`);
      }
      placed.set(c.id, n.id);
    }
    if (n.parsed.cards.length > MAX_CARDS) {
      problems.push(`deck ${n.id} would have ${n.parsed.cards.length} cards (max ${MAX_CARDS}): move some to another deck`);
    }
  }
  const missing = [...owner.keys()].filter((c) => !placed.has(c));
  if (missing.length && !allowDelete) {
    problems.push(`card(s) ${missing.join(', ')} are in no file: put them back, or close with allow_delete: true to delete them`);
  }
  for (const [c, facts] of fc._factsOf(missing)) {
    problems.push(`card ${c} carries verbatim facts (${facts.map((f) => f.code).join(', ')}): attach them to another card ` +
      '(attach_facts), then detach them, before deleting it');
  }
  // a card moved out of an unmodified file cannot happen (it would appear twice), so the decks to
  // write are exactly the modified files
  if (problems.length) {
    throw new FcError('EDIT_INVALID', `nothing was written, the session stays open:\n- ${problems.join('\n- ')}`);
  }

  const report = { closed: true, updated: [], cards_created: [], cards_moved: [], cards_deleted: missing, unchanged: [] };
  fc._withReason(reason, () => {
    fc._bulk(() => {
      const del = fc.db.prepare('DELETE FROM cards WHERE id = ?');
      for (const c of missing) del.run(c);
      const ins = fc.db.prepare('INSERT INTO cards(deck_id, position, question, short_answer, explanation) VALUES (?, ?, ?, ?, ?)');
      const upd = fc.db.prepare(`UPDATE cards SET deck_id = ?, position = ?, question = ?, short_answer = ?, explanation = ?,
        updated_at = CASE WHEN question = ? AND short_answer = ? AND explanation = ? THEN updated_at ELSE datetime('now') END
        WHERE id = ?`);
      for (const n of modified) {
        const row = fc._row(n.id);
        if (row.description !== n.parsed.description) {
          fc.db.prepare("UPDATE nodes SET description = ?, updated_at = datetime('now') WHERE id = ?").run(n.parsed.description, n.id);
        }
        n.parsed.cards.forEach((c, pos) => {
          if (c.id == null) {
            const id = Number(ins.run(n.id, pos, c.question, c.short_answer, c.explanation).lastInsertRowid);
            fc.setQuestionText(id, c.question_text ?? ''); // no section: automatic
            report.cards_created.push(id);
            return;
          }
          if (owner.get(c.id) !== n.id) report.cards_moved.push({ id: c.id, from: owner.get(c.id), to: n.id });
          upd.run(n.id, pos, c.question, c.short_answer, c.explanation, c.question, c.short_answer, c.explanation, c.id);
          fc.setQuestionText(c.id, c.question_text ?? ''); // no section: automatic
        });
        report.updated.push({ id: n.id, title: n.title, ...(n.kind === 'deck' ? { card_count: n.parsed.cards.length } : {}) });
      }
    });
    for (const n of modified.filter((x) => x.kind === 'deck')) {
      if (fc.cardCount(n.id) > MAX_CARDS) throw new FcError('DECK_FULL', `deck ${n.id} would have more than ${MAX_CARDS} cards`);
    }
  });
  report.unchanged = nodes.filter((n) => !n.modified).map((n) => n.id);
  const orphaned = fc.orphanedImages(missing);
  if (orphaned.length) report.orphaned_images = orphaned;
  clear(dir);
  return report;
}

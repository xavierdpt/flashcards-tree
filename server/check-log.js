// The log of the fact-checking (references.md, "The log"): table check_log, written by the log_*
// triggers of server/db.js. Here: reading it, preparing what the site publishes (log.html), and the
// entries deduced from the git history, which came before the log existed.
import { diffArrays } from 'diff';
import { FcError } from './db.js';
import { MAX_LOG_SIZE, PUBLISHED_LOG } from './limits.js';

export const LOG_KINDS = ['confirmed', 'corrected', 'changed', 'evidence', 'reset', 'deleted', 'assessed', 'tested'];
const FIELDS = ['question', 'short_answer', 'explanation'];
const CONTEXT = 8; // words kept around a change

// The words of log.html, sent with its data.
const TEXT = {
  en: {
    title: 'Fact-checking log', intro: 'What the checks found and changed, newest first. Red: what the card said before. Green: what it says now.',
    seeded: 'The entries marked “illustrative” come from before this log existed. They were rebuilt from the history of the project: the texts and dates are real, but the reasons were taken afterwards from the notes of the checks, and some changes are missing.',
    kinds: { confirmed: 'Confirmed', corrected: 'Corrected', changed: 'Text changed, to be checked again', evidence: 'Sources changed', reset: 'To be checked again', deleted: 'Deleted', assessed: 'Verbatim fact assessed', tested: 'Auto software check' },
    fields: { question: 'Question', short_answer: 'Short answer', explanation: 'Explanation', assessment: 'Assessment' },
    display: 'Display', views: { stacked: 'One above the other', side: 'Side by side', inline: 'In the text' },
    all: 'Everything', filter: 'Show', more: 'Show more', none: 'No entry.', reconstructed: 'illustrative', unknown: 'The text before the correction was not kept.', sources: 'sources', source: 'source',
    added: 'added', removed: 'removed', completed: 'explanation updated', oneCard: 'Only the entries of one card are shown.', everyCard: 'Show the whole log', noReason: 'The reason was not recorded.', error: 'The log could not be loaded.',
  },
  fr: {
    title: 'Journal des vérifications', intro: 'Ce que les vérifications ont trouvé et changé, du plus récent au plus ancien. Rouge : ce que la carte disait avant. Vert : ce qu’elle dit maintenant.',
    seeded: 'Les entrées marquées « illustratif » datent d’avant ce journal. Elles ont été reconstituées à partir de l’historique du projet : les textes et les dates sont réels, mais les raisons ont été tirées après coup des notes de vérification, et des changements manquent.',
    kinds: { confirmed: 'Confirmée', corrected: 'Corrigée', changed: 'Texte modifié, à revérifier', evidence: 'Sources modifiées', reset: 'À revérifier', deleted: 'Supprimée', assessed: 'Fait tel quel évalué', tested: 'Vérification logicielle automatique' },
    fields: { question: 'Question', short_answer: 'Réponse courte', explanation: 'Explication', assessment: 'Évaluation' },
    display: 'Présentation', views: { stacked: 'L’un au-dessus de l’autre', side: 'Côte à côte', inline: 'Dans le texte' },
    all: 'Tout', filter: 'Afficher', more: 'Afficher plus', none: 'Aucune entrée.', reconstructed: 'illustratif', unknown: 'Le texte d’avant la correction n’a pas été conservé.', sources: 'sources', source: 'source',
    added: 'ajoutée', removed: 'retirée', completed: 'justification mise à jour', oneCard: 'Seules les entrées d’une carte sont affichées.', everyCard: 'Afficher tout le journal', noReason: 'La raison n’a pas été notée.', error: 'Le journal n’a pas pu être chargé.',
  },
};
export const logText = (lang) => TEXT[lang] ?? TEXT[String(lang).split('-')[0]] ?? TEXT.en;

const parse = (r) => ({ ...r, before: r.before && JSON.parse(r.before), after: r.after && JSON.parse(r.after), sources: r.sources && JSON.parse(r.sources) });

export function readLog(fc, { cardId, kind, limit = 20 } = {}) {
  const rows = fc.db.prepare(`SELECT * FROM check_log WHERE (@cardId IS NULL OR card_id = @cardId) AND (@kind IS NULL OR kind = @kind)
    ORDER BY id DESC LIMIT @limit`).all({ cardId: cardId ?? null, kind: kind ?? null, limit });
  const { total, size } = fc.db.prepare('SELECT count(*) AS total, coalesce(sum(size), 0) AS size FROM check_log').get();
  return { total, size, max_size: MAX_LOG_SIZE, entries: rows.map(parse) };
}

/** Add the entries deduced from the git history ([{at, kind, card_id, reason, before?, after}]), once, before any logged one. */
export function seedLog(fc, entries) {
  return fc.tx(() => {
    if (fc.db.prepare('SELECT 1 FROM check_log').get()) throw new FcError('LOG_FIXED', 'the log is not empty');
    const add = fc.db.prepare(`INSERT INTO check_log(at, kind, origin, card_id, reason, before, after, summary)
      VALUES (@at, @kind, 'reconstructed', @card_id, @reason, @before, @after, @summary)`);
    for (const e of entries) {
      add.run({ summary: '', reason: '', ...e, before: e.before ? JSON.stringify(e.before) : null, after: e.after ? JSON.stringify(e.after) : null });
    }
    return { seeded: entries.length };
  });
}

/**
 * The changes from a to b, by words (jsdiff): [text that stays, or [what goes, what comes]]. The text far
 * from any change is replaced by "…". One or two words that stay between two changes are part of the change:
 * whole phrases read better than scattered words.
 */
export function diffParts(a, b) {
  const words = (s) => s.split(/\s+/).filter(Boolean);
  const runs = diffArrays(words(a), words(b));
  const parts = []; // {same: words} or {del: words, ins: words}
  runs.forEach(({ value, added, removed }, k) => {
    const last = parts.at(-1);
    if (added || removed) {
      const type = added ? 'ins' : 'del';
      if (last?.del) last[type].push(...value); else parts.push({ del: [], ins: [], [type]: [...value] });
    } else if (value.length <= 2 && last?.del && k < runs.length - 1) {
      last.del.push(...value);
      last.ins.push(...value);
    } else parts.push({ same: value });
  });
  return parts.map((x, k) => {
    if (!x.same) return [x.del.join(' '), x.ins.join(' ')];
    const head = k === 0 ? [] : x.same.slice(0, CONTEXT);
    const tail = k === parts.length - 1 ? [] : x.same.slice(-CONTEXT);
    return (x.same.length <= head.length + tail.length + 3 ? x.same : [...head, '…', ...tail]).join(' ');
  });
}

/**
 * What log.html shows, newest first, at most `limit`: a verdict takes in the changes of the text and of
 * the citations that led to it since the previous one (`steps`); those that no verdict followed stand alone.
 */
export function publishedLog(fc, { href, questionOf, sourceTitle, limit = PUBLISHED_LOG }) {
  const waiting = new Map(); // card id -> entries that no verdict has followed yet
  const out = [];
  for (const r of fc.db.prepare('SELECT * FROM check_log ORDER BY id').all().map(parse)) {
    if (r.kind === 'changed' || r.kind === 'evidence') {
      if (!waiting.has(r.card_id)) waiting.set(r.card_id, []);
      waiting.get(r.card_id).push(r);
    } else if (r.kind === 'confirmed' || r.kind === 'corrected' || r.kind === 'tested') {
      out.push({ ...r, steps: waiting.get(r.card_id) ?? [] });
      waiting.delete(r.card_id);
    } else out.push(r);
  }
  out.push(...[...waiting.values()].flat());
  const diffs = (r, fields) => fields.filter((f) => r.before && r.after && r.before[f] !== r.after[f])
    .map((f) => ({ field: f, parts: diffParts(r.before[f], r.after[f]) }));
  const evidence = (r) => ({
    source: r.source_id, title: sourceTitle(r.source_id) ?? '',
    from: r.before?.stance ?? null, to: r.after?.stance ?? null, ...(r.reason ? { reason: r.reason } : {}),
  });
  return out.sort((a, b) => b.id - a.id).slice(0, limit).map((r) => {
    const to = r.card_id && href(r.card_id);
    const changes = r.kind === 'assessed' ? diffs(r, ['assessment']) : r.kind === 'evidence' ? [] : diffs(r, FIELDS);
    return {
      date: r.at.slice(0, 10), kind: r.kind, card: r.card_id, question: (to && questionOf(r.card_id)) || (r.before ?? r.after)?.question || '',
      ...(to ? { href: to } : {}), ...(r.origin === 'reconstructed' ? { reconstructed: true } : {}), ...(r.reason ? { reason: r.reason } : {}),
      ...(changes.length ? { changes } : {}), ...(r.kind === 'corrected' && !r.before ? { unknown: true } : {}),
      ...(r.kind === 'evidence' ? { evidence: [evidence(r)] } : {}),
      ...(r.steps?.some((s) => s.kind === 'evidence') ? { evidence: r.steps.filter((s) => s.kind === 'evidence').map(evidence) } : {}),
      ...(r.sources?.length ? { sources: r.sources.length } : {}),
    };
  });
}

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { renderMarkdown } from '../../shared/render.js';
import { labels } from '../../shared/labels.js';
import { mountScene } from '../../shared/scene-view.js';
import {
  DEFAULT_LANG, MAX_ANSWER, MAX_CARDS, MAX_CHILDREN, MAX_DESCRIPTION, MAX_EXPLANATION, MAX_QUESTION,
  MIN_CARDS_WARN, TARGET_CARDS, op, deckOfCard, parseTags,
} from './api.js';

// Read-only viewer: nodes and cards are created and edited only from Claude sessions through
// the MCP / command line tools (see CLAUDE.md). Markdown and maths are rendered by the same
// code as the published site (shared/render.js).

/** Markdown + maths, typeset by MathJax once it is loaded. */
function Md({ text, className = '' }) {
  const ref = useRef(null);
  const html = useMemo(() => ({ __html: DOMPurify.sanitize(renderMarkdown(text || '')) }), [text]);
  useLayoutEffect(() => {
    const el = ref.current;
    const mj = window.MathJax;
    if (!el || !mj?.startup?.promise) return undefined; // not loaded yet: its startup typesets the page
    mj.startup.promise.then(() => { mj.typesetClear?.([el]); return mj.typesetPromise([el]); }).catch(() => {});
    return undefined;
  }, [html]);
  return <div ref={ref} className={`md ${className}`} dangerouslySetInnerHTML={html} />;
}

const fmt = (n) => n.toLocaleString('en-US');

/** How full a text is, against its limit: blue, orange from 75 %, red from 90 %. */
function Meter({ length, max, label, wide = false }) {
  const pct = Math.min(100, (length / max) * 100);
  const level = pct >= 90 ? 'high' : pct >= 75 ? 'mid' : 'low';
  return (
    <span className={`meter ${level}${wide ? ' wide' : ''}`} title={`${fmt(max - length)} characters left`}>
      {label && <span className="meter-name">{label}</span>}
      <span className="meter-bar" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={length}
        aria-label={label || 'size'}>
        <span className="meter-fill" style={{ width: `${pct}%` }} />
      </span>
      <span className="meter-label">{fmt(length)}/{fmt(max)}</span>
    </span>
  );
}

/** Deck size against the target (TARGET_CARDS) and the hard limit (MAX_CARDS). */
function DeckSize({ count }) {
  const level = count >= MAX_CARDS ? 'high' : count < MIN_CARDS_WARN || count > TARGET_CARDS ? 'mid' : 'low';
  return (
    <span className={`meter ${level} wide`}
      title={`target ${TARGET_CARDS} cards, ${MIN_CARDS_WARN}–${MAX_CARDS} while restructuring`}>
      <span className="meter-name">cards</span>
      <span className="meter-bar"><span className="meter-fill" style={{ width: `${(count / MAX_CARDS) * 100}%` }} />
        <span className="meter-target" style={{ left: `${(TARGET_CARDS / MAX_CARDS) * 100}%` }} /></span>
      <span className="meter-label">{count} (target {TARGET_CARDS}, max {MAX_CARDS})</span>
    </span>
  );
}

const Lang = ({ lang }) => (lang && lang !== DEFAULT_LANG ? <span className="lang" title="language">{lang}</span> : null);

function TreeItem({ node, selectedId, onSelect, open, toggle }) {
  const isOpen = open.has(node.id);
  const deck = node.kind === 'deck';
  const off = deck && (node.card_count < MIN_CARDS_WARN || node.card_count > TARGET_CARDS);
  return (
    <li>
      <div className={`tree-row${node.id === selectedId ? ' selected' : ''}`}>
        <button className="twisty" onClick={() => toggle(node.id)} disabled={deck || !node.child_count}
          aria-label={isOpen ? 'collapse' : 'expand'}>
          {deck ? '▪' : node.child_count ? (isOpen ? '▾' : '▸') : '·'}
        </button>
        <button className={`tree-title ${node.kind}`} onClick={() => onSelect(node.id)}>{node.title}</button>
        <Lang lang={node.lang} />
        {deck && <span className={`count${off ? ' off' : ''}`} title="cards">{node.card_count}</span>}
        {!deck && node.child_count >= MAX_CHILDREN && <span className="full" title={`${MAX_CHILDREN}/${MAX_CHILDREN} children`}>full</span>}
      </div>
      {isOpen && node.children?.length > 0 && (
        <ul>{node.children.map((c) => (
          <TreeItem key={c.id} node={c} selectedId={selectedId} onSelect={onSelect} open={open} toggle={toggle} />
        ))}</ul>
      )}
    </li>
  );
}

const Tags = ({ tags, onTag }) => (
  <div className="tags">{tags.map((t) => (
    <button key={t} className="tag" onClick={() => onTag?.(t)} title="find decks with this tag">{t}</button>
  ))}</div>
);

function SearchPanel({ onSelect, initialTag }) {
  const [mode, setMode] = useState('text');
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  const run = useCallback(async (m = mode, query = q) => {
    if (!query.trim()) return;
    setError('');
    try {
      setResults(m === 'tags'
        ? await op('find_nodes_by_tags', { tags: parseTags(query), partial: true })
        : await op('search_text', { query }));
    } catch (e) { setError(e.message); }
  }, [mode, q]);

  useEffect(() => {
    if (initialTag) { setMode('tags'); setQ(initialTag.tag); run('tags', initialTag.tag); }
  }, [initialTag]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="search">
      <div className="row">
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="text">Text</option>
          <option value="tags">Tags</option>
        </select>
        <input placeholder={mode === 'tags' ? 'integrals, calculus, …' : 'full-text search'} value={q}
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()} />
      </div>
      {error && <p className="error">{error}</p>}
      {results && (
        <ul className="results">
          {results.length === 0 && <li className="muted">No match</li>}
          {results.map((r) => (
            <li key={`${r.id}-${r.card_id ?? ''}`}>
              <button onClick={() => onSelect(r.id, r.card_id)}>
                {r.title}{r.card_id && <span className="muted"> · card {r.card_position + 1}</span>}
              </button>
              <div className="muted small">{r.path}</div>
              {r.matched_tags && <div className="small">matched: {r.matched_tags.join(', ')}</div>}
              {r.snippet && <div className="small">{r.snippet}</div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * A card image that opens enlarged over the page on click (same behaviour as the site, see
 * server/site/card-view.js): fitted to the screen, a click on it zooms further, a click beside it,
 * the close button or Escape closes it.
 */
function CardImage({ src, inline }) {
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [widths, setWidths] = useState(null);
  const thumb = useRef(null);
  const overlay = useRef(null);
  const close = useCallback(() => { setOpen(false); setZoomed(false); }, []);
  useEffect(() => {
    if (!open) return undefined;
    const img = thumb.current;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const ratio = img?.naturalWidth && img?.naturalHeight ? img.naturalHeight / img.naturalWidth : 0.5;
    const fit = Math.max(200, Math.min(vw - 24, (vh - 72) / ratio));
    setWidths({ fit, zoomed: Math.min(fit * 2.5, Math.max(fit, 1800)) });
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    document.documentElement.classList.add('zoom-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
      document.documentElement.classList.remove('zoom-open');
    };
  }, [open, close]);
  const onOverlayClick = (e) => {
    if (e.target.tagName !== 'IMG') { close(); return; }
    // keep the point clicked under the pointer while zooming
    const r = e.target.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    const fy = (e.clientY - r.top) / r.height;
    const { clientX, clientY } = e;
    const img = e.target;
    setZoomed((z) => !z);
    requestAnimationFrame(() => {
      const r2 = img.getBoundingClientRect();
      overlay.current.scrollLeft += r2.left + fx * r2.width - clientX;
      overlay.current.scrollTop += r2.top + fy * r2.height - clientY;
    });
  };
  return (
    <>
      <img ref={thumb} className={`card-image${inline ? ' card-image-inline' : ''}`} src={src} alt="" loading="lazy"
        title="Enlarge the image" onClick={() => setOpen(true)} />
      {open && widths && (
        <div ref={overlay} className={`zoom${zoomed ? ' zoomed' : ''}`} role="dialog" aria-modal="true" onClick={onOverlayClick}>
          <button type="button" className="zoom-close" aria-label="Close">×</button>
          <img className="zoom-image" src={src} alt="" style={{ width: `${zoomed ? widths.zoomed : widths.fit}px` }} />
        </div>
      )}
    </>
  );
}

const STANCE_LABEL = { supports: 'supports', nuances: 'nuances', contradicts: 'contradicts' };

/** A source as cited, casually: venue, linked title, year (references.md). */
function Cite({ src }) {
  return (
    <span className="cite">
      {src.venue && <>{src.venue}, </>}
      <a href={src.url} target="_blank" rel="noopener noreferrer">{src.title}</a>
      {src.year ? <>, {src.year}</> : null}
    </span>
  );
}

/** What a source studies, once someone looked. */
const SUBJECT_LABEL = { humans: 'humans', animals: 'animals', lab: 'lab', none: 'other subject', synthesis: 'summary of studies' };
const Subjects = ({ subjects }) => (subjects ? <span className="subjects">{subjects.map((s) => SUBJECT_LABEL[s]).join(' + ')}</span> : null);

const Stance = ({ stance }) => <span className={`stance stance-${stance}`}>{STANCE_LABEL[stance] ?? stance}</span>;

/** The quotes of a citation: the start and the end of the passages to look for in the source. */
function Quotes({ quotes }) {
  if (!quotes?.length) return null;
  return (
    <div className="quotes">
      {quotes.map((q, i) => (
        <blockquote key={i}>
          <q>{q.start}{q.end && <> <span className="cut">[…]</span> {q.end}</>}</q>{' '}
          <cite>{[q.origin === 'abstract' ? 'Abstract' : 'Full text', q.locator, q.end && `${q.length} characters`].filter(Boolean).join(', ')}</cite>
        </blockquote>
      ))}
    </div>
  );
}

/** The references of a card: stance, source, justification; each opens the references view. */
function CardReferences({ citations, onSource }) {
  if (!citations?.length) return null;
  return (
    <div className="references">
      <h5>References ({citations.length})</h5>
      <ul>
        {citations.map((r) => (
          <li key={r.source_id}>
            <Stance stance={r.stance} /> <Cite src={r} /> <Subjects subjects={r.subjects} />{' '}
            <button className="link small" title="All the cards citing this source" onClick={() => onSource(r.source_id)}>source {r.source_id} ↗</button>
            <Md className="justification" text={r.justification} />
            {r.locator && <span className="muted small locator">{r.locator}</span>}
            <Quotes quotes={r.quotes} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Fact-checking state of a card, for its header line. */
function factCheckLabel(card) {
  const s = card.software_check;
  const a = card.advice?.length ? ` · not ${card.advice.join(', ')} advice` : '';
  return a + (s ? ` · auto software check${s.stale ? ' (changed since)' : ''}` : '') + sourceCheckLabel(card);
}
function sourceCheckLabel(card) {
  if (card.fact_check) return ` · ${card.fact_check.verdict}${card.fact_check.stale ? ' (changed since)' : ''}`;
  if (card.citations?.length) return ` · fact check in progress${card.to_check ? ' (to be fact-checked)' : ''}`;
  if (card.to_check) return ' · to be fact-checked';
  if (card.no_source) return ' · no check needed';
  return '';
}

const ACCESS_LABEL = {
  full_text: 'full text read', abstract_untried: 'abstract only, full text not tried', abstract_paywalled: 'abstract only, paywalled',
};

/** Every source with the cards citing it (find_sources with include_cards). */
function ReferencesView({ focus, onSelect }) {
  const [sources, setSources] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    op('find_sources', { include_cards: true, limit: 5000 }).then(setSources).catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (sources && focus) document.getElementById(`source-${focus}`)?.scrollIntoView({ block: 'start' });
  }, [sources, focus]);
  if (error) return <p className="error">{error}</p>;
  if (!sources) return <p className="muted">Loading…</p>;
  const cited = sources.reduce((n, s) => n + s.cards.length, 0);
  return (
    <article>
      <h2>References</h2>
      <p className="muted">{sources.length} source(s), {cited} citation(s). Each citation says whether the source
        supports, nuances or contradicts the card, and why.</p>
      {sources.length === 0 && <p className="muted">No source yet: fact-checking is described in references.md.</p>}
      <ol className="sources">
        {sources.map((s) => (
          <li key={s.id} id={`source-${s.id}`} className={`card source${String(focus) === String(s.id) ? ' focus' : ''}`}>
            <div><Cite src={s} /> {s.subjects ? <Subjects subjects={s.subjects} /> : <span className="subjects unclassified">not classified yet</span>} <span className="muted small">source {s.id}{s.kind !== 'other' ? ` · ${s.kind}` : ''}{s.doi ? ` · doi ${s.doi}` : ''}{ACCESS_LABEL[s.access] ? ` · ${ACCESS_LABEL[s.access]}${s.access_checked ? `, checked ${s.access_checked}` : ''}` : ''}</span></div>
            {s.authors && <div className="muted small">{s.authors}</div>}
            {s.note && <div className="muted small">{s.note}</div>}
            {s.cards.length === 0 ? <p className="muted small">cited by no card</p> : (
              <ul className="citations">
                {s.cards.map((c) => (
                  <li key={c.card_id}>
                    <Stance stance={c.stance} /> <button className="link" onClick={() => onSelect(c.deck_id, c.card_id)}>card {c.card_id}</button>
                    <span className="muted small"> {c.deck}</span>
                    <Md className="cited-question" text={c.question} />
                    <Md className="justification" text={c.justification} />
                    {c.locator && <span className="muted small locator">{c.locator}</span>}
                    <Quotes quotes={c.quotes} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </article>
  );
}

function Card({ card, index, showAnswers, onSource }) {
  const [open, setOpen] = useState(showAnswers);
  useEffect(() => setOpen(showAnswers), [showAnswers]);
  return (
    <li className="flashcard card" id={`card-${card.id}`}>
      <div className="card-head">
        <span className="card-num">{index + 1}</span>
        <span className="muted small"><a href={`#card-${card.id}`} title="link to this card">card {card.id}</a>{card.question_image ? ' · question image' : ''}{card.answer_image ? ' · answer image' : ''}{card.image ? ' · image' : card.scene ? ' · 3D scene' : card.no_image ? ' · no image' : ''}{factCheckLabel(card)}</span>
        <span className="card-meters">
          <Meter length={card.question.length} max={MAX_QUESTION} label="Q" />
          <Meter length={card.short_answer.length} max={MAX_ANSWER} label="A" />
          <Meter length={card.explanation.length} max={MAX_EXPLANATION} label="E" />
        </span>
      </div>
      <Md className="question" text={card.question} />
      {card.question_image && <CardImage src={`/${card.question_image}`} inline />}
      <button className="link" onClick={() => setOpen(!open)}>{open ? 'Hide answer' : 'Show answer'}</button>
      {open && (
        <>
          <Md className="answer" text={card.short_answer} />
          {card.answer_image && <CardImage src={`/${card.answer_image}`} inline />}
          {card.explanation && <Md className="explanation" text={card.explanation} />}
          {card.image && <CardImage src={`/${card.image}`} />}
          {card.scene && <CardScene src={`/${card.scene}`} title={card.scene_title} />}
          {card.facts?.map((f) => (
            <blockquote key={f.code} className="fact"><Md text={f.text} /><cite>verbatim fact {f.code} · {f.source ? `${f.source} (source no. ${f.source_id} on the site)` : `source no. ${f.source_id}`}</cite>{f.assessment && <Md text={`**Assessment:** ${f.assessment}`} />}</blockquote>
          ))}
          <CardReferences citations={card.citations} onSource={onSource} />
        </>
      )}
    </li>
  );
}

/** The 3D scene of a card (three_scenes.md), run by the same player as on the site. */
function CardScene({ src, title }) {
  const box = useRef(null);
  useEffect(() => mountScene(box.current, { src, title, three: '/three/three.js', labels: labels('en') }), [src, title]);
  return <div ref={box} className="card-scene" />;
}

function CheckBanner({ check }) {
  const [open, setOpen] = useState(false);
  if (!check) return null;
  const { problems, warnings } = check;
  if (!problems.length && !warnings.length) return null;
  return (
    <div className={`check ${problems.length ? 'bad' : 'warn'}`}>
      <button className="link" onClick={() => setOpen(!open)}>
        check: {problems.length} problem(s), {warnings.length} warning(s) {open ? '▾' : '▸'}
      </button>
      {open && <ul>{[...problems, ...warnings].map((p) => <li key={p}>{p}</li>)}</ul>}
    </div>
  );
}

/** The node or card named by the address: #node-<id>, or #card-<id> as on the published site. */
function fromAddress() {
  const m = /^#(node|card)-([1-9]\d*)$/.exec(window.location.hash);
  return m && { kind: m[1], id: Number(m[2]) };
}

/**
 * Scroll to a card and keep it at the top while the images, maths and scenes above it load and push
 * it down: for 4 seconds, or until the reader does something. Returns a function that stops it.
 */
function holdInView(card) {
  const align = () => card.scrollIntoView({ block: 'start' });
  const sizes = new ResizeObserver(align);
  const actions = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  const stop = () => {
    sizes.disconnect();
    clearTimeout(timer);
    for (const a of actions) window.removeEventListener(a, stop);
  };
  const timer = setTimeout(stop, 4000);
  for (const a of actions) window.addEventListener(a, stop, { passive: true });
  align();
  sizes.observe(card.parentElement);
  return stop;
}

export default function App() {
  const [tree, setTree] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [node, setNode] = useState(null);
  const [open, setOpen] = useState(new Set());
  const [tagQuery, setTagQuery] = useState(null);
  const [check, setCheck] = useState(null);
  const [showAnswers, setShowAnswers] = useState(true);
  const [scrollTo, setScrollTo] = useState(null);
  const stopHolding = useRef(() => {});
  const [error, setError] = useState('');
  const [refsView, setRefsView] = useState(null); // null: the tree; {focus: source id or null}: the references

  const loadTree = useCallback(async () => {
    const [t, c] = await Promise.all([op('get_tree'), op('check')]);
    setTree(t);
    setCheck(c);
    return t;
  }, []);

  // show a node, unfolded in the tree, and scroll to one of its cards
  const show = useCallback(async (id, cardId = null) => {
    stopHolding.current();
    setRefsView(null);
    setSelectedId(id);
    setScrollTo(cardId ? { deck: id, card: cardId } : null);
    const n = await op('get_node', { id, include_content: false });
    setOpen((o) => new Set([...o, ...n.path.slice(0, -1).map((p) => p.id), ...(n.kind === 'category' ? [id] : [])]));
  }, []);

  // the address decides what is shown: when the page opens, with Back and Forward, or when it is edited
  useEffect(() => {
    let rootId = null;
    const follow = async () => {
      const to = fromAddress();
      setError('');
      try {
        if (to?.kind === 'card') await show(await deckOfCard(to.id), to.id);
        else if (to || rootId != null) await show(to ? to.id : rootId);
      } catch (e) {
        if (rootId != null) show(rootId);
        setError(e.message);
      }
    };
    loadTree().then((t) => {
      if (t) { rootId = t.id; setOpen(new Set([t.id])); }
      return follow();
    }).catch((e) => setError(e.message));
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [loadTree, show]);

  useEffect(() => {
    if (selectedId == null) return;
    op('get_node', { id: selectedId }).then(setNode).catch((e) => setError(e.message));
  }, [selectedId]);

  useEffect(() => {
    if (!scrollTo || node?.id !== scrollTo.deck) return;
    stopHolding.current();
    const card = document.getElementById(`card-${scrollTo.card}`);
    if (card) stopHolding.current = holdInView(card);
    setScrollTo(null);
  }, [node, scrollTo]);

  const select = (id, cardId) => {
    const address = cardId ? `#card-${cardId}` : `#node-${id}`;
    if (window.location.hash !== address) window.location.hash = address; // followed by hashchange
    else show(id, cardId).catch((e) => setError(e.message));
  };

  const toggle = (id) => setOpen((o) => {
    const n = new Set(o);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  // Content changes happen in Claude sessions: reload the tree, the check and the current node.
  const refresh = async () => {
    setError('');
    try {
      const t = await loadTree();
      const id = selectedId ?? t?.id;
      if (id != null) {
        setNode(await op('get_node', { id }).catch(() => (setSelectedId(t?.id), null)));
      }
    } catch (e) { setError(e.message); }
  };

  return (
    <div className="app">
      <header>
        <h1>Flashcards Tree</h1>
        <span className="muted">read-only · content is edited from Claude sessions</span>
        <button className="secondary refresh" onClick={refresh}>Refresh</button>
        <button className="secondary" onClick={() => setRefsView(refsView ? null : { focus: null, at: Date.now() })}>
          {refsView ? 'Back to the tree' : 'References'}
        </button>
      </header>
      <aside>
        <SearchPanel onSelect={select} initialTag={tagQuery} />
        <CheckBanner check={check} />
        <nav className="tree">
          {tree ? <ul><TreeItem node={tree} selectedId={selectedId} onSelect={select} open={open} toggle={toggle} /></ul>
            : <p className="muted">Empty tree: ask Claude to create the first category.</p>}
        </nav>
      </aside>
      <main>
        {error && <p className="error" onClick={() => setError('')}>{error}</p>}
        {refsView && <ReferencesView key={refsView.at} focus={refsView.focus} onSelect={select} />}
        {!refsView && node && (
          <article lang={node.lang}>
            <div className="breadcrumb">
              {node.path.map((p, i) => (
                <span key={p.id}>{i > 0 && ' › '}<button onClick={() => select(p.id)}>{p.title}</button></span>
              ))}
            </div>
            <h2>{node.title} <span className="kind">{node.kind}</span> <Lang lang={node.lang} /></h2>
            {node.kind === 'deck' && <Tags tags={node.tags} onTag={(t) => setTagQuery({ tag: t, at: Date.now() })} />}
            <div className="meters">
              <Meter length={node.description_length} max={node.max_description ?? MAX_DESCRIPTION} label="description" wide />
              {node.kind === 'deck' && <DeckSize count={node.card_count} />}
            </div>
            {node.description && <Md className="description card" text={node.description} />}

            {node.kind === 'deck' ? (
              <>
                <label className="toggle">
                  <input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} />
                  show answers
                </label>
                {node.cards.length === 0 ? <p className="muted">No cards yet.</p> : (
                  <ol className="flashcards">
                    {node.cards.map((c, i) => <Card key={c.id} card={c} index={i} showAnswers={showAnswers}
                      onSource={(sid) => setRefsView({ focus: sid, at: Date.now() })} />)}
                  </ol>
                )}
              </>
            ) : (
              <section className="card">
                <h4>Children ({node.children.length}/{MAX_CHILDREN})</h4>
                {node.children.length === 0 ? <p className="muted">none</p> : (
                  <ul>{node.children.map((c) => (
                    <li key={c.id}>
                      <button onClick={() => select(c.id)}>{c.title}</button> <Lang lang={c.lang} />
                      <span className="muted small"> {c.kind === 'deck' ? `deck · ${c.card_count} cards` : `category · ${c.child_count} children`}</span>
                    </li>
                  ))}</ul>
                )}
              </section>
            )}

            <section className="card links">
              <h4>Links</h4>
              {node.links_out.length + node.links_in.length === 0 && <p className="muted">none</p>}
              <ul>
                {node.links_out.map((l) => (
                  <li key={`o${l.id}`}>→ <button onClick={() => select(l.id)}>{l.title}</button>{l.note && <span className="muted"> — {l.note}</span>}</li>
                ))}
                {node.links_in.map((l) => (
                  <li key={`i${l.id}`}>← <button onClick={() => select(l.id)}>{l.title}</button>{l.note && <span className="muted"> — {l.note}</span>}</li>
                ))}
              </ul>
            </section>
          </article>
        )}
      </main>
    </div>
  );
}

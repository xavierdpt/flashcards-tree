// When the tab of a page read can be closed (browser/outcome.mjs): only on a certain outcome.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY, HTML_FULL, PDF_FULL, judge, withoutReferences } from '../browser/outcome.mjs';

const url = 'https://journal.example/article/1';
const words = (n) => 'word '.repeat(Math.ceil(n / 5));
const article = `Title\nAbstract\n${words(900)}\n2. Methods\n${words(HTML_FULL)}\n3. Results\n${words(900)}\nDiscussion\n${words(900)}`;
const is = (page, outcome, close) => {
  const j = judge({ url, ...page });
  assert.deepEqual([j.outcome, j.close], [outcome, close]);
  assert.ok(j.reason);
};

test('a full text closes the tab', () => {
  is({ text: article }, 'full_text', true);
  is({ text: `${article}\nReferences\n${words(9000)}` }, 'full_text', true);
  is({ text: words(PDF_FULL + 10), pdf: true }, 'full_text', true);
  is({ text: words(HTML_FULL + 10), url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1/' }, 'full_text', true);
});

test('an abstract, however long its page, stays open', () => {
  const abstract = `Abstract\nMethods\n${words(400)}\nResults\n${words(400)}\nConclusions\n${words(200)}`;
  is({ text: abstract }, 'partial', false);
  is({ text: `${abstract}\nReferences\n${words(40000)}` }, 'partial', false);
  is({ text: article, url: 'https://pubmed.ncbi.nlm.nih.gov/?term=x' }, 'partial', false);
  is({ text: `${article}\nGet full access to this article` }, 'partial', false); // long because of readers' comments
  is({ text: `${article}\nAccess this article` }, 'full_text', true); // open articles of Springer
  is({ text: words(HTML_FULL * 2) }, 'partial', false); // long, but no sign of an article
});

test('robot checks, scans and embedded readers stay open', () => {
  is({ blocked: true, status: 403, text: 'Just a moment...' }, 'blocked', false);
  is({ text: 'cover', pdf: true }, 'partial', false);
  is({ text: '', embedded: true }, 'partial', false);
});

test('hard errors and empty pages close the tab', () => {
  is({ status: 403, text: '403 Forbidden' }, 'http_error', true);
  is({ status: 404, text: words(500) }, 'http_error', true);
  is({ failed: true }, 'unreachable', true);
  is({ text: 'x'.repeat(EMPTY - 1) }, 'empty', true);
  is({ status: 403, text: words(5000) }, 'partial', false); // an error status, but a page with content
});

test('withoutReferences cuts at the last list of references', () => {
  assert.equal(withoutReferences('References\na\nReferences (12)\nb'), 'References\na');
  assert.equal(withoutReferences('a\nb'), 'a\nb');
});

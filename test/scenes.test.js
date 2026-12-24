// 3D scenes of the cards (three_scenes.md): rules of the files, checks, export, and every scene of
// the project built and posed at each of its steps, without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { FlashcardsTree } from '../server/db.js';
import { exportSite } from '../server/export.js';
import { sceneIds, sceneProblems, sceneTitle, threeBundle } from '../shared/scene.js';

const SCENES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scenes');
const code = (fn) => { try { fn(); } catch (e) { return e.code || e.message; } return 'no error'; };
const GOOD = "export const title = 'A cube, seen from the side';\nexport const steps = [\n  { caption: 'One', state: { az: 0, el: 0 } },\n];\nexport default function build({ THREE }) {}\n";
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><title>T</title></svg>';

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-scene-'));
  const imageDir = path.join(dir, 'svg'), sceneDir = path.join(dir, 'scenes');
  fs.mkdirSync(imageDir);
  fs.mkdirSync(sceneDir);
  const fc = new FlashcardsTree(':memory:', { imageDir, sceneDir, toolsDir: null });
  const root = fc.createNode({ kind: 'category', title: 'Root' }).id;
  const deck = fc.createNode({ parentId: root, kind: 'deck', title: 'Deck', tags: ['t'],
    cards: [1, 2, 3].map((i) => ({ question: `Q${i}?`, short_answer: `A${i}` })) }).id;
  const ids = fc.cardsOf(deck).map((c) => c.id);
  const scene = (id, source = GOOD) => fs.writeFileSync(path.join(sceneDir, `${id}.js`), source);
  return { dir, imageDir, fc, deck, ids, scene };
}

test('scene rules: title, steps, builder, nothing imported or fetched', () => {
  assert.deepEqual(sceneProblems(GOOD), []); // the word "from" in a title is not an import
  assert.equal(sceneTitle(GOOD), 'A cube, seen from the side');
  assert.match(sceneProblems('').join(), /title.*steps.*default function/);
  assert.match(sceneProblems(`import * as T from 'three';\n${GOOD}`).join(), /no imports/);
  assert.match(sceneProblems(`export * from 'three';\n${GOOD}`).join(), /no imports/);
  assert.match(sceneProblems(`${GOOD}const x = import('./x.js');`).join(), /no imports/);
  assert.match(sceneProblems(`${GOOD}fetch('x');`).join(), /no network/);
});

test('a scene is the illustration of its card: candidates, verdicts, checks, orphans', () => {
  const { fc, deck, ids, scene, imageDir } = setup();
  scene(ids[0]);
  assert.equal(fc.getNode(deck).cards[0].scene, `scenes/${ids[0]}.js`);
  assert.equal(fc.imageStats().with_image, 1);
  assert.deepEqual(fc.imageCandidates(50).cards.map((c) => c.id).sort(), ids.slice(1).sort());
  assert.equal(code(() => fc.markNoImage([ids[0]])), 'IMAGE_EXISTS');
  fc.syncMedia();
  assert.deepEqual(fc.check().problems, []);
  fs.writeFileSync(path.join(imageDir, `${ids[0]}.svg`), SVG);
  assert.match(fc.check().problems.join('\n'), /both an image .* and a 3D scene/);
  fs.rmSync(path.join(imageDir, `${ids[0]}.svg`));
  scene(ids[1], 'nothing');
  assert.match(fc.check().problems.join('\n'), new RegExp(`scenes/${ids[1]}.js: needs export const title`));
  scene(ids[1]);
  assert.deepEqual(fc.deleteCards([ids[1]]).orphaned_images, [`scenes/${ids[1]}.js`]);
  assert.match(fc.check().warnings.join('\n'), /scene .* belongs to no card/);
});

test('export: scenes, their player and three.js, only when a card has a scene', () => {
  const { dir, fc, deck, ids, scene } = setup();
  assert.equal(exportSite(fc, path.join(dir, 'without')).scenes, 0);
  assert.ok(!fs.existsSync(path.join(dir, 'without', 'assets', 'three.js')));
  scene(ids[0]);
  fc.syncMedia();
  const site = path.join(dir, 'with');
  assert.equal(exportSite(fc, site).scenes, 1);
  for (const f of ['assets/three.js', 'assets/scene-view.js', `scenes/${ids[0]}.js`]) assert.ok(fs.existsSync(path.join(site, f)), f);
  const { cards } = JSON.parse(fs.readFileSync(path.join(site, 'data', 'decks', `${deck}.json`), 'utf8'));
  assert.match(cards[0].scene.src, new RegExp(`^scenes/${ids[0]}\\.js\\?v=[a-z0-9]+$`));
  assert.equal(cards[0].scene.title, 'A cube, seen from the side');
  assert.equal(cards[1].scene, undefined);
});

test('three.js is bundled for older phones: no syntax newer than 2020', () => {
  const source = threeBundle();
  assert.doesNotMatch(source, /static\s*\{/, 'static blocks: iOS 16.4');
  assert.doesNotMatch(source, /[\w$)\]](\?\?|\|\||&&)=/, 'logical assignment: iOS 14');
  assert.match(source, /prototype, 'at'/);
});

for (const id of sceneIds(SCENES)) {
  test(`scene ${id}: builds, and every step has a caption and a valid state`, async () => {
    const { default: build, steps } = await import(path.join(SCENES, `${id}.js`));
    const { object, pose, view } = build({ THREE, text: () => ({ texture: new THREE.Texture(), aspect: 5 }) });
    assert.ok(object.isObject3D);
    assert.ok(view.distance > 0);
    if (view.free) assert.equal(new Set(steps.map((s) => `${s.state.az},${s.state.el}`)).size, 1, 'a free view: the steps must not turn the object themselves');
    const keys = Object.keys(steps[0].state).sort();
    assert.ok(keys.includes('az') && keys.includes('el'));
    for (const s of steps) {
      assert.ok(s.caption);
      assert.deepEqual(Object.keys(s.state).sort(), keys, 'every step sets the same values');
      pose(s.state, { moving: false });
      const box = new THREE.Box3().setFromObject(object);
      assert.ok([...box.min, ...box.max].every(Number.isFinite), 'finite coordinates');
    }
  });
}

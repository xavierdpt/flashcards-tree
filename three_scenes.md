# 3D scenes (three.js)

A card's illustration (under its explanation) can be a **3D scene** instead of an SVG: the reader
goes through its steps with buttons and drags to turn the object. A card has an image **or** a
scene, never both, and `fc_check` reports a card with the two. Question and answer images are
always SVG.

Everything `svg_images.md` says about which cards to illustrate, one draw at a time, only when the
user asks, applies to scenes too. **Prefer an SVG.** Make a scene only when the idea depends on
seeing several sides of an object or on a movement in space (fabric folded or turned over, a
knot, a mechanism), and a flat picture was or would be confusing.

## Where things are

| path | what |
|---|---|
| `scenes/<card id>.js` | the scene, written by hand (there is no generator) |
| `shared/scene-view.js` | the player shared by all scenes, in the viewer and on the site: loading, steps, captions, turning |
| `shared/scene.js` | the rules of the files, and the bundling of three.js |
| `svg-tools/preview-scene.mjs` | renders every step to `work/svg-preview/<id>-scene.png` |

## The file

```js
export const title = 'What the scene shows, in one sentence (the alternative text)';
export const steps = [
  { caption: 'Shown under the scene.', state: { az: 25, el: 15, fold: 0 } },
  { caption: 'The next step.', state: { az: 200, el: 15, fold: 1 }, duration: 2000 },
];
export default function build({ THREE, text }) {
  const object = new THREE.Group();
  // ...
  return {
    object,
    pose(state, { moving }) { /* put the object in this state */ },
    view: { distance: 560, target: [0, 0, 0], fov: 26, ratio: 0.8 },
  };
}
```

- **`steps`**: `state` holds the camera angles in degrees (`az` around the object, `el` above it)
  and any other numbers the scene needs. Every step gives the **same** keys. The player animates
  every number from one step to the next (1.4 s, or the step's `duration` in ms).
- **`pose`** draws one state, and must depend on that state only: the player calls it with
  in-between values, forwards and backwards. `moving` is true during a transition.
- **`text(string, { color, weight })`** returns `{ texture, aspect }`, to lay a label on a surface.
- **`view.ratio`** is the height of the picture divided by its width.
- **`view.free: true`** lets the reader turn the object during the movements too, and keeps their angle
  from step to step, until a double click or "start again". Only for a scene whose steps all have the
  same `az` and `el` (a test checks it): otherwise, a step that shows another side would miss it.
  Without it, the reader can turn the object between two movements, and each step brings its own view
  back. A free scene must hold from every side: look at it from behind and from above.
- `title` stays on one line. No `import`, no network access, no storage: the scene gets what it
  uses from the player.

Keep it like the other images: few elements, short labels readable at a phone's width (330 px),
the same colours, captions of one or two lines in the card's language, five steps or so.

**Staging.** One action per step. Keep the camera still while something moves, on the side that the
moving part faces: move it only to show another side, in a step of its own. Nothing appears from
nowhere (a new part appears first, and is seen, then moves into place). Show what holds the object together, even when it was done
before the first step. Follow the real order of the work, and don't leave a part out to simplify when
the others make no sense without it: stitches come after what they hold, sewn by a needle. Every movement
must be possible with real fabric: a piece bends or folds, it doesn't shrink, come off pass through
another one, or grow out of nothing (show the yarn it comes from); check which layer ends up behind which. Look at positions between the steps too, not only at the steps.

## What the player does

three.js is loaded once per page, the first time a scene comes on screen, so other cards cost
nothing. A scene runs only while it is visible. With "reduce motion" set on the device, steps
change without animation. Without WebGL, a message says that the scene is not supported: there
is no fallback image, so the card's text must be enough on its own.

## Phones

- three.js is bundled for browsers of about 2020 (`BROWSERS` in `shared/scene.js`): newer syntax would
  stop every scene on an older phone. The player and the scene files are served as written, so
  don't use syntax or methods newer than that in them (no `??=`, `.at()`, `static {}`).
- Labels must come from `text()`, which draws its own reduced copies of the text: labels that relied on
  WebGL for this did not appear on a phone.
- When a scene fails, the reason is shown in small print under the message.

## Workflow

1. Write `scenes/<card id>.js`. If the card has an SVG, delete it and its generator.
2. `bin/node svg-tools/preview-scene.mjs <card id>`, then look at
   `work/svg-preview/<card id>-scene.png`: each step correct, labels readable, nothing cut off.
3. `bin/run npm test` (every scene is built and posed at each step), then `fc_sync_media` once the scene is
   finished (it raises the version of the card), and `fc_check`.
4. Report the card, what each step shows, and that the user can try it in the viewer.

When a card is deleted, delete its scene (`orphaned_images` lists it). Scenes are committed like
images, and `bin/publish` refuses while `scenes/` has uncommitted changes.

three.js is pinned in `package.json`. It has no minified build of its own, so `shared/scene.js`
bundles one with esbuild. After updating it, preview every scene.

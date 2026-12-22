// Player of the 3D scenes of the cards (three_scenes.md), in the browser: used by the viewer
// (client/src/App.jsx) and by the published site (server/site/card-view.js, as assets/scene-view.js).
//   - three.js is loaded once for the page, the first time a scene is visible: import() returns the
//     same module to every caller, and waits when it is still loading;
//   - a scene runs only while it is on screen, and draws only when something changes;
//   - the reader goes through the steps with two buttons, and drags to turn the object; changing
//     step brings the view back to the step's own;
//   - without WebGL 2, or when a file cannot be loaded, a message takes the scene's place.
const DEG = Math.PI / 180;
const TRANSITION = 1400; // ms, unless the step has its own `duration`
const ease = (u) => u * u * (3 - 2 * u);

const DEFAULT_LABELS = {
  sceneBack: 'Back', sceneNext: 'Next step', sceneRestart: 'Start again', sceneDrag: 'Drag to turn',
  sceneLoading: 'Loading the 3D scene…', sceneUnsupported: 'This 3D scene is not supported by your browser.',
};

function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
}

/**
 * Helper given to the scenes: a texture with a line of text on a transparent background.
 * {texture, aspect} (aspect = width / height), to lay on a surface.
 */
function textTexture(THREE, text, { color = '#162142', weight = 600 } = {}) {
  const px = 96, pad = 12;
  const canvas = document.createElement('canvas');
  const font = `${weight} ${px}px system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`;
  let g = canvas.getContext('2d');
  g.font = font;
  canvas.width = Math.ceil(g.measureText(text).width) + 2 * pad;
  canvas.height = Math.ceil(px * 1.3);
  g = canvas.getContext('2d'); // resizing resets the context
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = 'middle';
  g.fillText(text, pad, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, aspect: canvas.width / canvas.height };
}

/** Free the GPU memory of an object and its children. */
function disposeObject(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat().filter(Boolean)) { m.map?.dispose(); m.dispose(); }
  });
}

/**
 * Put the scene of the module `src` in `container`. `three`: URL of the three.js module.
 * `step`: the first step shown. Returns a function that removes everything.
 */
export function mountScene(container, { src, title = '', three, labels = {}, step: firstStep = 0 }) {
  const L = { ...DEFAULT_LABELS, ...Object.fromEntries(Object.entries(labels).filter(([, v]) => v)) };
  const root = el('div', 'scene');
  const stage = el('div', 'scene-stage');
  stage.setAttribute('role', 'img');
  if (title) stage.setAttribute('aria-label', title);
  const message = el('p', 'scene-message', L.sceneLoading);
  stage.appendChild(message);
  const caption = el('p', 'scene-caption');
  caption.setAttribute('aria-live', 'polite');
  const controls = el('div', 'scene-controls');
  const back = el('button', 'scene-button', `← ${L.sceneBack}`);
  const count = el('span', 'scene-count');
  const next = el('button', 'scene-button scene-next');
  back.type = 'button';
  next.type = 'button';
  controls.append(back, count, next);
  controls.hidden = true;
  root.append(stage, caption, controls);
  container.appendChild(root);

  let step = firstStep;      // kept while the scene is stopped
  let running = null;        // {stop, show} while on screen
  let starting = false;
  let visible = false;
  let gone = false;

  function fail(error) {
    if (typeof console !== 'undefined') console.error(error);
    observer.disconnect();
    message.textContent = L.sceneUnsupported;
    message.hidden = false;
    caption.textContent = '';
    controls.hidden = true;
  }

  async function start() {
    if (running || starting) return;
    starting = true;
    try {
      const [THREE, scene] = await Promise.all([
        import(/* @vite-ignore */ three), import(/* @vite-ignore */ src),
      ]);
      if (visible && !gone) running = run(THREE, scene);
    } catch (e) {
      fail(e);
    } finally {
      starting = false;
    }
  }

  function run(THREE, scene) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); // throws without WebGL 2
    const canvas = renderer.domElement;
    canvas.className = 'scene-canvas';
    const world = new THREE.Scene();
    world.add(new THREE.HemisphereLight(0xffffff, 0xdfe5ee, 2.4));
    const lamp = new THREE.DirectionalLight(0xffffff, 0.9);
    const { object, view, pose } = scene.default({ THREE, text: (t, o) => textTexture(THREE, t, o) });
    world.add(object);
    const camera = new THREE.PerspectiveCamera(view.fov ?? 26, 1, view.distance / 10, view.distance * 4);
    camera.add(lamp);
    lamp.position.set(-0.4, 0.8, 1).multiplyScalar(view.distance);
    world.add(camera);
    const target = new THREE.Vector3(...(view.target ?? [0, 0, 0]));

    const steps = scene.steps;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const turn = { az: 0, el: 0 };       // what the reader added to the step's view, in degrees
    let state = { ...steps[step].state };
    let move = null;                     // the transition under way
    let frame = 0;

    function draw(now) {
      frame = 0;
      if (move) {
        const u = Math.min(1, (now - move.t0) / move.duration), k = ease(u);
        for (const key of Object.keys(move.to)) state[key] = move.from[key] + (move.to[key] - move.from[key]) * k;
        turn.az = move.turn.az * (1 - k);
        turn.el = move.turn.el * (1 - k);
        if (u === 1) move = null;
      }
      pose(state, { moving: !!move });
      const az = (state.az + turn.az) * DEG, elev = Math.max(-85, Math.min(85, state.el + turn.el)) * DEG;
      camera.position.set(Math.sin(az) * Math.cos(elev), Math.sin(elev), Math.cos(az) * Math.cos(elev))
        .multiplyScalar(view.distance).add(target);
      camera.lookAt(target);
      renderer.render(world, camera);
      if (move) request();
    }
    const request = () => { if (!frame) frame = requestAnimationFrame(draw); };

    function show(n, animate = true) {
      step = n;
      caption.textContent = steps[n].caption;
      count.textContent = `${n + 1} / ${steps.length}`;
      back.disabled = n === 0;
      next.textContent = n === steps.length - 1 ? `↺ ${L.sceneRestart}` : `${L.sceneNext} →`;
      // whole turns made by the reader are not undone one by one
      turn.az = ((turn.az + 180) % 360 + 360) % 360 - 180;
      if (animate && !still) {
        move = { from: { ...state }, to: steps[n].state, turn: { ...turn }, t0: performance.now(), duration: steps[n].duration ?? TRANSITION };
      } else {
        move = null;
        state = { ...steps[n].state };
        turn.az = turn.el = 0;
      }
      request();
    }

    function resize() {
      const w = stage.clientWidth, h = Math.round(w * (view.ratio ?? 0.8));
      if (!w) return;
      stage.style.height = `${h}px`;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      request();
    }
    const sizes = new ResizeObserver(resize);

    // drag to turn; on a touch screen a vertical drag still scrolls the page (touch-action: pan-y)
    let drag = null;
    canvas.title = L.sceneDrag;
    canvas.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || move) return;
      turn.az -= (e.clientX - drag.x) * 0.5;
      turn.el = Math.max(-85 - state.el, Math.min(85 - state.el, turn.el + (e.clientY - drag.y) * 0.4));
      drag = { x: e.clientX, y: e.clientY };
      request();
    });
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; });

    message.hidden = true;
    controls.hidden = false;
    stage.appendChild(canvas);
    sizes.observe(stage);
    show(step, false);
    resize();
    return {
      show,
      steps: steps.length,
      stop() {
        cancelAnimationFrame(frame);
        sizes.disconnect();
        disposeObject(world);
        renderer.dispose();
        renderer.forceContextLoss(); // browsers allow only a few WebGL contexts per page
        canvas.remove();
      },
    };
  }

  function stop() {
    running?.stop();
    running = null;
  }

  back.addEventListener('click', () => { if (running && step > 0) running.show(step - 1); });
  next.addEventListener('click', () => { if (running) running.show((step + 1) % running.steps); });

  // cards and explanations are hidden until they are asked for: start when the scene is on screen
  const observer = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) start(); else stop();
  }, { rootMargin: '100px' });
  observer.observe(root);

  return () => { gone = true; observer.disconnect(); stop(); root.remove(); };
}

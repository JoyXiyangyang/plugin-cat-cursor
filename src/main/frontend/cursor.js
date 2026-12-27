const options = document.currentScript.dataset;
if (document.getElementById('halo-cat-cursor')) return;
const touchEnabled = options.mobile === 'true';
if (
  !touchEnabled &&
  matchMedia('(pointer: coarse) and (hover: none)').matches &&
  !matchMedia('(any-pointer: fine)').matches
)
  return;
const canToggle = options.toggle !== 'false';
const readingEnabled = options.reading !== 'false';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
if (!canToggle && reduce.matches) return;

function readSession(key) {
  try {
    return sessionStorage.getItem('halo-cat-cursor.' + key);
  } catch {
    return null;
  }
}
function saveSession(key, value) {
  try {
    sessionStorage.setItem('halo-cat-cursor.' + key, value);
  } catch {
    /* Storage blocked. Retain the current page's in-memory selection. */
  }
}
// The existing per-pool keys now hold the last draw, also across an upgrade.
const pool = new Map([
  ['random', ['coat', catIds]],
  ['random-other', ['coat.other', otherIds]],
  ['random-all', ['coat.all', coatIds]],
]).get(options.coat);
const changeOnPage = pool && options.randomMode !== 'session';
function chooseCoat() {
  if (!pool) return coatIds.includes(options.coat) ? options.coat : 'black';
  const [key, ids] = pool;
  const last = readSession(key) ?? host.dataset.coat;
  if (!changeOnPage && ids.includes(last)) return last;
  const candidates = ids.filter((id) => id !== last);
  const id = candidates[Math.floor(Math.random() * candidates.length)];
  saveSession(key, id);
  return id;
}
function applyCoat() {
  host.dataset.coat = chooseCoat();
  selectPet(host.dataset.coat);
}
const scale = Number(options.scale) || 1;
const fps = Number(options.fps) || 60;
if (Number(options.sleep) > 0) CatController.TUNE.sleepAfter = Number(options.sleep);

const host = document.createElement('div');
host.id = 'halo-cat-cursor';
applyCoat();
host.style.cssText =
  'position:fixed;inset:0;pointer-events:none;z-index:2147483000;overflow:hidden;';
const root = host.attachShadow({ mode: 'open' });

function layer() {
  const canvas = document.createElement('canvas');
  const size = 2 * Math.ceil(150 * scale);
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(size * ratio);
  canvas.style.cssText =
    'position:absolute;pointer-events:none;left:0;top:0;width:' +
    size +
    'px;height:' +
    size +
    'px;';
  canvas.setAttribute('aria-hidden', 'true');
  root.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.scale(canvas.width / size, canvas.width / size);
  return {
    canvas,
    ctx,
    half: size / 2,
    place(x, y) {
      canvas.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      ctx.clearRect(0, 0, size, size);
    },
  };
}

const catLayer = layer();
catLayer.canvas.style.transition = 'opacity 180ms ease';
const ball = yarnLayer(layer(), scale);
document.body.append(host);
const cursorStyle = document.createElement('style');
const cursorClass = 'halo-cat-laser';
// A native cursor image has no frame latency. If images are blocked, keep the crosshair.
if (options.pointer === 'dot') {
  const dot =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="5" fill="#fc343d" stroke="white" stroke-width="2"/></svg>';
  cursorStyle.textContent =
    'html.' +
    cursorClass +
    ',html.' +
    cursorClass +
    ' *{cursor:url("data:image/svg+xml,' +
    encodeURIComponent(dot) +
    '") 8 8,crosshair!important}';
  document.head.append(cursorStyle);
}
const controls = new AbortController();
const listen = (target, type, fn) =>
  target.addEventListener(type, fn, { capture: true, passive: true, signal: controls.signal });
let cat, frame, last, nextDraw, drag, previous, tap, reader, pendingPaw;
const savedPause = canToggle ? readSession('paused') : null;
let paused = savedPause === null ? reduce.matches : savedPause === 'true';
const interactive =
  'input,textarea,select,button,a,video,audio,iframe,canvas,[contenteditable]:not([contenteditable=false]),[draggable=true],[role=button],[role=textbox]';
const editing =
  'input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox]';
const modal =
  'dialog[open],[aria-modal=true]:not([aria-hidden=true]),.pswp--open,.fancybox__container,.medium-zoom-overlay--opened,[data-lightbox][aria-hidden=false]';
// Do not rescan a long article for overlays on every pointer sample.
let modalOpen = Boolean(document.querySelector(modal));

function laser(show) {
  if (options.pointer === 'dot') document.documentElement.classList.toggle(cursorClass, show);
}
function stop() {
  cancelAnimationFrame(frame);
  frame = cat = drag = previous = tap = reader = pendingPaw = null;
  delete host.dataset.reading;
  catLayer.canvas.style.opacity = '';
  ball.reset();
  catLayer.canvas.hidden = true;
  laser(false);
  host.dataset.state = 'hidden';
}
function destroy() {
  stop();
  controls.abort();
  observer.disconnect();
  cursorStyle.remove();
  host.remove();
}
function avoid(leavingEditor = false, allowSelection = false) {
  return (
    paused ||
    document.hidden ||
    (!leavingEditor && document.activeElement?.matches(editing)) ||
    (!allowSelection && window.getSelection()?.isCollapsed === false) ||
    modalOpen
  );
}
function changeReading(mode, dim) {
  previous = drag = pendingPaw = null;
  if (mode) {
    host.dataset.reading = mode;
    cat.drop();
    ball.reset();
    laser(false);
  } else {
    delete host.dataset.reading;
  }
  catLayer.canvas.style.opacity = dim ? '0.16' : '';
}
function start(x, y, now) {
  if (cat) return;
  cat = CatController.create({ x, y, scale });
  cat.setBounds(innerWidth, innerHeight);
  last = now - 16;
  nextDraw = now;
  catLayer.canvas.hidden = false;
  frame = requestAnimationFrame(tick);
}
function tick(now) {
  if (!host.isConnected) return destroy();
  if (now + 1 < nextDraw) {
    frame = requestAnimationFrame(tick);
    return;
  }
  try {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    reader?.advance(now, dt);
    if (pendingPaw && !reader?.returnPoint) {
      cat.press(pendingPaw);
      pendingPaw = null;
    }
    const p = cat.update(dt, now);
    reader?.pose(p, dt);
    if (host.dataset.state !== p.state) host.dataset.state = p.state;
    const interval = 1000 / (p.state === 'sleep' ? 10 : fps);
    nextDraw = Math.max(nextDraw + interval, now + interval * 0.5);
    const x = Math.round(p.x) - catLayer.half;
    const y = Math.round(p.y) - catLayer.half - Math.round(40 * scale);
    catLayer.place(x, y);
    CatRig.draw(catLayer.ctx, p.pose, {
      x: p.x - x,
      y: p.y - y,
      scale: p.scale,
      view: [-x, -y, innerWidth - x, innerHeight - y],
    });
    ball.draw(cat, p, dt, now);
    frame = requestAnimationFrame(tick);
  } catch (error) {
    destroy();
    console.warn('[CatCursor]', error);
  }
}
function finishDrag() {
  drag = null;
  ball.release(cat, performance.now());
}
function pointer(event) {
  if (event.pointerType === 'touch' || !event.isPrimary || paused) return;
  const target = event.target;
  if (
    target === host ||
    target.closest?.(editing) ||
    avoid(event.type === 'pointerdown', readingEnabled)
  )
    return stop();
  const { clientX: x, clientY: y } = event;
  const now = performance.now();
  start(x, y, now);
  if (readingEnabled && !reader) reader = readingMotion(cat, scale, interactive, changeReading);
  if (reader?.pointer(event, now, drag)) {
    laser(false);
    return;
  }
  const returning = reader?.returnPoint;
  if (!returning && (!previous || previous.x !== x || previous.y !== y)) {
    previous = { x, y };
    cat.pointerMove(x, y, now);
    if (host.dataset.state === 'sleep') nextDraw = Math.min(nextDraw, now);
  }
  if (event.type === 'pointerdown') {
    if (event.button >= 0 && event.button <= 2) {
      const paw = ['left', 'both', 'right'][event.button];
      // press(paw, x, y) also moves the controller. Finish the run first.
      if (returning) pendingPaw = paw;
      else cat.press(paw, x, y, now);
    }
    if (host.dataset.state === 'sleep') nextDraw = Math.min(nextDraw, now);
    if (options.yarn !== 'false' && event.button === 0 && !target.closest?.(interactive))
      drag = { x, y };
  } else if (!(event.buttons & 1)) {
    if (drag) finishDrag();
  } else if (drag && !ball.held && Math.hypot(x - drag.x, y - drag.y) > 5) {
    pendingPaw = null;
    ball.begin(cat, returning?.x ?? x, returning?.y ?? y);
  }
  laser(!ball.held && !target.closest?.(interactive));
}

if (canToggle) {
  const style = document.createElement('style');
  style.textContent = `
        button{position:absolute;bottom:max(env(safe-area-inset-bottom),16px);left:16px;
          cursor:pointer;pointer-events:auto;border:1px solid #49342224;background:#fffaf1;
          color:#42302b;width:38px;height:38px;display:grid;place-items:center;padding:0;
          border-radius:50%;box-shadow:0 2px 9px #29130018}
        button:hover{background:#ffe2b9}
        button:focus-visible{outline:3px solid #e87936;outline-offset:3px}
        button[aria-pressed="true"]{background:#f1f0ee;color:#746b66}
        button[aria-pressed="false"] path:last-child{display:none}
        @media (pointer:coarse){button{width:44px;height:44px}}
        @media print{button,canvas{display:none}}`;
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('part', 'toggle');
  button.innerHTML =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<ellipse cx="4" cy="10" rx="2.2" ry="3" transform="rotate(-23 4 10)"/>' +
    '<ellipse cx="20" cy="10" rx="2.2" ry="3" transform="rotate(23 20 10)"/>' +
    '<ellipse cx="9" cy="5.5" rx="2.3" ry="3.4"/><ellipse cx="15" cy="5.5" rx="2.3" ry="3.4"/>' +
    '<path d="M12 10c-3 0-8 6-7 9 1.4 4 5 1 7 1s5.6 3 7-1c1-3-4-9-7-9"/>' +
    '<path d="M3 21 21 3" stroke="#d4663c" stroke-width="2.6" stroke-linecap="round"/></svg>';
  function updateButton() {
    button.title = paused ? '恢复猫猫光标' : '暂停猫猫光标';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(paused));
  }
  updateButton();
  root.append(style, button);
  listen(button, 'click', () => {
    paused = !paused;
    saveSession('paused', String(paused));
    stop();
    updateButton();
  });
  listen(reduce, 'change', () => {
    paused = reduce.matches;
    saveSession('paused', String(paused));
    stop();
    updateButton();
  });
} else {
  listen(reduce, 'change', () => {
    paused = reduce.matches;
    stop();
  });
}

if (touchEnabled) {
  listen(window, 'pointerdown', (event) => {
    if (event.pointerType !== 'touch') return;
    stop();
    if (
      event.isPrimary &&
      event.target !== host &&
      !event.target.closest?.(interactive) &&
      !avoid()
    )
      tap = { id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now() };
  });
  listen(window, 'pointerup', (event) => {
    if (!tap || event.pointerId !== tap.id) return;
    const { x, y, at } = tap;
    tap = null;
    const now = performance.now();
    if (now - at > 300 || Math.hypot(x - event.clientX, y - event.clientY) > 10 || avoid()) return;
    const top = Math.max(50, y - 35);
    start(x, top, now);
    cat.press('left', x, top, now);
  });
}
listen(window, 'pointermove', pointer);
listen(window, 'pointerdown', pointer);
listen(window, 'pointerup', pointer);
listen(window, 'pointercancel', stop);
// Capturing listeners also receive blur and pointerleave from descendants.
// Only leaving the document should cancel a drag across ordinary page elements.
listen(window, 'blur', (event) => {
  if (event.target === window) stop();
});
listen(window, 'dragstart', stop);
listen(window, 'resize', stop);
listen(document.documentElement, 'pointerleave', (event) => {
  if (event.target === document.documentElement && event.pointerType !== 'touch') stop();
});
listen(document, 'visibilitychange', stop);
listen(document, 'selectionchange', () => {
  if (reader) reader.invalidate();
  else if (window.getSelection()?.isCollapsed === false) stop();
});
listen(document, 'scroll', () => {
  if (reader && !drag) reader.invalidate(true);
});
listen(document, 'focusin', (event) => {
  if (event.target.matches?.(editing)) stop();
});
listen(window, 'wheel', (event) => {
  if (!cat || reader?.active || event.ctrlKey || avoid()) return;
  const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
  cat.scroll(event.deltaX * factor, event.deltaY * factor, performance.now());
  if (host.dataset.state === 'sleep') nextDraw = performance.now();
});
listen(window, 'pagehide', (event) => (event.persisted ? stop() : destroy()));
// A restored document keeps its original script. Partial navigation can also
// keep this instance alive. Ignore anchor jumps and same-URL history updates.
const pageKey = () => location.pathname + location.search;
let currentPage = pageKey();
function onPageChange() {
  if (!changeOnPage || !host.isConnected || currentPage === pageKey()) return;
  currentPage = pageKey();
  stop();
  applyCoat();
}
if (changeOnPage) {
  listen(window, 'pageshow', (event) => {
    if (!event.persisted) return;
    currentPage = pageKey();
    stop();
    applyCoat();
  });
  if (window.navigation) listen(window.navigation, 'currententrychange', onPageChange);
  else listen(window, 'popstate', onPageChange);
}
const observer = new MutationObserver((changes) => {
  if (!host.isConnected) return destroy();
  if (changeOnPage && !window.navigation) onPageChange();
  if (
    !modalOpen &&
    !changes.some((change) =>
      change.type === 'attributes'
        ? change.target.matches(modal)
        : Array.from(change.addedNodes).some(
            (node) => node.matches?.(modal) || node.querySelector?.(modal),
          ),
    )
  )
    return;
  modalOpen = Boolean(document.querySelector(modal));
  if (modalOpen) stop();
});
observer.observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['open', 'aria-modal', 'aria-hidden', 'class'],
});
stop();

// A caret can snap to text even in the empty space beside a paragraph.
// Check the glyph on either side of it before treating a point as reading.
function textUnderPointer(x, y, interactive) {
  const hit = document.elementFromPoint(x, y);
  if (!hit || hit.closest(interactive + ',nav,[role=navigation],[role=menu]')) return null;
  const caret = document.caretPositionFromPoint?.(x, y) ?? document.caretRangeFromPoint?.(x, y);
  const node = caret?.offsetNode ?? caret?.startContainer;
  if (node?.nodeType !== Node.TEXT_NODE || !hit.contains(node)) return null;
  const element = node.parentElement;
  if (getComputedStyle(element).userSelect === 'none') return null;
  const offset = caret.offset ?? caret.startOffset;
  const range = document.createRange();
  for (const i of [offset, offset - 1]) {
    if (i < 0 || i >= node.length) continue;
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const glyph = range.getBoundingClientRect();
    if (x < glyph.left || x > glyph.right || y < glyph.top || y > glyph.bottom) continue;
    const block = element.closest('p,li,pre,blockquote,figcaption,td,th,dt,dd,h1,h2,h3,h4,h5,h6');
    if (block) return block.getBoundingClientRect();
    // Themes sometimes render body text directly inside a div.
    range.selectNodeContents(node);
    return range.getBoundingClientRect();
  }
  return null;
}

function selectedTextBox(selection) {
  let box = null;
  for (let i = 0; i < selection.rangeCount; i++) {
    const rect = selection.getRangeAt(i).getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    box = box
      ? {
          left: Math.min(rect.left, box.left),
          right: Math.max(rect.right, box.right),
          top: Math.min(rect.top, box.top),
          bottom: Math.max(rect.bottom, box.bottom),
        }
      : rect;
  }
  return box;
}

// Targets are paw positions. The seated body is above and mostly to the
// right of the target. Keep the same spot as the selection grows if it fits.
function readingSpot(box, point, scale, last) {
  const pad = 12;
  const left = 32 * scale + pad;
  const right = 116 * scale + pad;
  const above = 122 * scale + pad;
  const below = 24 * scale + pad;
  const minX = left;
  const maxX = innerWidth - right;
  const minY = above;
  const maxY = innerHeight - below;
  const fits = (p) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;
  if (
    last &&
    !last.dim &&
    fits(last) &&
    (last.x + right <= box.left ||
      last.x - left >= box.right ||
      last.y + below <= box.top ||
      last.y - above >= box.bottom)
  )
    return last;
  const x = Math.max(minX, Math.min(maxX, point.x - 40 * scale));
  const y = Math.max(minY, Math.min(maxY, point.y + 42 * scale));
  const nearest = (positions) =>
    positions
      .filter(fits)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  return (
    nearest([
      { x: box.right + left, y },
      { x: box.left - right, y },
    ]) ||
    nearest([
      { x, y: box.top - below },
      { x, y: box.bottom + above },
    ]) ||
    // A full-screen selection has no free margin. Stay faint at the far edge.
    (last?.dim
      ? last
      : { x: Math.max(0, maxX), y: point.y > innerHeight / 2 ? minY : maxY, dim: true })
  );
}

function readingMotion(cat, scale, interactive, onChange) {
  let pointer,
    spot,
    motion,
    mode,
    tilt = 0;
  let checkAt = Infinity;
  let leaveAt = 0;

  function steer(goal, now) {
    const start = motion?.current ?? spot ?? pointer;
    const distance = Math.hypot(goal.x - start.x, goal.y - start.y);
    const duration = Math.min(650, 220 + distance * 0.55);
    motion = { start, goal, current: start, now, duration };
    cat.pointerLeave(); // Reset shake detection before driving a synthetic path.
  }

  function check(now, immediate = false) {
    checkAt = Infinity;
    const selection = window.getSelection();
    const selected = selection?.isCollapsed === false;
    const box = selected
      ? selectedTextBox(selection)
      : textUnderPointer(pointer.x, pointer.y, interactive);
    if (box || selected) {
      leaveAt = 0;
      const next = readingSpot(
        box || document.documentElement.getBoundingClientRect(),
        pointer,
        scale,
        spot,
      );
      if (next !== spot) steer(next, now);
      const kind = selected ? 'selection' : 'hover';
      if (kind !== mode || next.dim !== spot?.dim) onChange(kind, next.dim);
      spot = next;
      mode = kind;
    } else if (spot) {
      // Crossing a gap between words or lines should not recall the pet.
      if (!immediate && mode === 'hover' && !leaveAt) leaveAt = now + 100;
      if (!immediate && now < leaveAt) {
        checkAt = leaveAt;
        return;
      }
      steer(pointer, now);
      spot = mode = null;
      leaveAt = 0;
      onChange(null);
    }
  }

  return {
    get active() {
      return Boolean(spot);
    },
    get returnPoint() {
      return !spot && motion?.current;
    },
    invalidate(scrolling = false) {
      if (pointer) checkAt = scrolling && !spot ? performance.now() + 160 : 0;
    },
    pointer(event, now, dragging) {
      const next = { x: event.clientX, y: event.clientY };
      const selected = window.getSelection()?.isCollapsed === false;
      const down = event.type === 'pointerdown';
      pointer = next;
      if (selected) {
        if (mode !== 'selection') checkAt = 0;
        return true;
      }
      if (dragging && event.buttons & 1) {
        checkAt = Infinity;
      } else if (down) {
        check(now, true);
      } else {
        // Wait for a short pause before measuring text on an ordinary move.
        checkAt = spot ? 0 : now + 160;
      }
      if (spot) return true;
      // A press can arrive while the pet is still crossing the page. Retarget
      // the return without handing the raw pointer back to the controller.
      if (motion) motion.goal = next;
      return false;
    },
    advance(now, dt) {
      if (now >= checkAt) check(now);
      if (!motion) return;
      const { start, goal, current, duration } = motion;
      const t = Math.min(1, Math.max(0, (now - motion.now) / duration));
      const ease = t * t * (3 - 2 * t);
      // A late change of direction can move the interpolated target by hundreds
      // of pixels. Keep walking toward it even if the original timer has ended.
      const dx = start.x + (goal.x - start.x) * ease - current.x;
      const dy = start.y + (goal.y - start.y) * ease - current.y;
      const step = Math.max(2200, 2 * innerWidth, 2 * innerHeight) * dt;
      const fraction = step / Math.max(step, Math.hypot(dx, dy));
      motion.current = {
        x: current.x + dx * fraction,
        y: current.y + dy * fraction,
      };
      cat.pointerMove(motion.current.x, motion.current.y, now);
      if (t === 1 && fraction === 1) {
        cat.pointerLeave();
        motion = null;
      }
    },
    pose(frame, dt) {
      // Lean the head toward the reader once seated. Ease out before sleep.
      const look = spot && frame.state === 'sit' ? Math.sign(pointer.x - frame.x) : 0;
      tilt += (look - tilt) * (1 - Math.exp(-dt / 0.18));
      frame.pose.head.yaw += tilt * 0.22;
      frame.pose.head.roll -= tilt * 0.13;
    },
  };
}

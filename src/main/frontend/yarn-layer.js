// Port of the two-layer grab / carry / drop interaction from CatCursor desktop.js.
function yarnLayer(surface, scale) {
  const sin = Math.sin(CatRig.ELEVATION);
  const cos = Math.cos(CatRig.ELEVATION);
  let yarn, held, released, gripTime, grabbed;
  function grab(cat) {
    return cat.grab({ height: (yarn.b.r * 1.45) / scale, dy: yarn.b.r * cos });
  }
  function reset() {
    yarn = null;
    held = false;
    surface.canvas.hidden = true;
  }
  reset();
  return {
    get held() {
      return held;
    },
    reset,
    begin(cat, x, y) {
      yarn = createYarn();
      yarn.bounds(0, innerWidth, 0, innerHeight, scale, true);
      const b = yarn.b;
      b.x = x;
      b.z = (y + b.r * cos) / sin;
      b.tail.forEach((t, i) => {
        t.x = x + i * b.r * 0.2;
        t.z = b.z + Math.sin(i * 0.62) * b.r * 0.42;
      });
      held = true;
      gripTime = 0;
      grabbed = grab(cat);
    },
    release(cat, now) {
      if (!held) return;
      cat.drop();
      held = false;
      released = now;
      const b = yarn.b;
      const speed = Math.hypot(b.vx, b.vz);
      const factor = speed < 60 ? 0 : Math.min(1, 1100 / speed);
      b.vx *= factor;
      b.vz *= factor;
    },
    draw(cat, p, dt, now) {
      if (!yarn) return;
      const b = yarn.b;
      if (held) {
        if (!grabbed) grabbed = grab(cat);
        gripTime += dt;
        const g = p.grip?.g || 0,
          angle = p.pose.root.yaw;
        const x = p.hotspot.x,
          y = p.hotspot.y + b.r * cos;
        const tx = x + g * ((p.grip?.x || 0) + Math.sin(angle) * b.r * 0.85 - x);
        const ty = y + g * ((p.grip?.y || 0) + Math.cos(angle) * b.r * 0.85 * sin - y);
        const blend = Math.max(1 - Math.exp(-dt / 0.035), Math.min(1, gripTime / 0.3));
        yarn.carry(b.x + (tx - b.x) * blend, b.z + (ty / sin - b.z) * blend, dt);
      } else if (now - released >= 900) {
        reset();
        return;
      }
      yarn.step(dt, held);
      const x = Math.round(b.x) - surface.half,
        y = Math.round(b.z * sin) - surface.half;
      surface.canvas.hidden = false;
      surface.canvas.style.opacity = held ? 1 : Math.min(1, (900 - now + released) / 500);
      surface.place(x, y);
      surface.ctx.save();
      surface.ctx.translate(-x, -y);
      yarn.draw(surface.ctx);
      surface.ctx.restore();
    },
  };
}

const catIds = [
  'black',
  'orange',
  'white',
  'tabby',
  'tuxedo',
  'calico',
  'british',
  'american',
  'siamese',
  'ragdoll',
  'maine',
  'bengal',
];
const otherIds = ['dog', 'pug', 'dachshund', 'hamster', 'rabbit', 'fox'];
const coatIds = [...catIds, ...otherIds];

// Choose the skeleton and motion together, before the controller samples the gait.
function selectPet(id) {
  CatRig.coat = id;
  engine.CatClips.animal = catIds.includes(id) ? 'cat' : id === 'fox' ? 'dog' : id;
}

function registerCoat(id, fur, rim, eye, traits = {}) {
  const { stripe, ...rig } = traits;
  CatRig.addAnimal(id, {
    ...rig,
    coats: {
      [id]: {
        ...CatRig.COATS.orange,
        label: id,
        fur,
        rim,
        eye,
        stripe,
        pupil: '#211d28',
        lid: '#392839',
      },
    },
  });
}

// Draw patches on the moving skeleton. CatRig clips to the projected contour.
// Ignore markings on a part that has turned behind the head or body.
function markings(ctx, b, pose, r, { coat }) {
  const id = coat.label;
  const dark = id === 'siamese' ? '#553831' : id === 'ragdoll' ? '#907366' : '#292531';
  const ginger = '#ea8940';
  const near = (p, radius, mask) => r.depthAt(p.x, p.y, mask) < p.depth + radius;
  function spot(point, radius, color, mask) {
    const p = r.project(point);
    if (!near(p, radius, mask)) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, 2 * Math.PI);
    ctx.fill();
  }
  function tail(color, rings = false) {
    for (let i = 0; i < b.tail.length; i++) {
      if (rings && i % 3 !== 0) continue;
      const radius = b._.tr(i);
      spot(b.tail[i], radius + 1, color, 1 << r.TAIL);
      if (!rings && i)
        spot(r.lerpV(b.tail[i - 1], b.tail[i], 0.5), radius + 0.9, color, 1 << r.TAIL);
    }
  }
  function face(az, el, width, height, color) {
    const project = r.decal(b, az, el);
    ctx.fillStyle = color;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < 40; i++) {
      const a = (i * Math.PI) / 20;
      const p = project(width * Math.cos(a), height * Math.sin(a));
      if (!p.ok) continue;
      if (started) ctx.lineTo(p.u, p.v);
      else ctx.moveTo(p.u, p.v);
      started = true;
    }
    ctx.fill();
  }
  function ear(side, color) {
    const ear = b[side],
      mask = 1 << (side === 'earL' ? r.EARL : r.EARR);
    for (let i = 0; i <= 6; i++)
      spot(r.lerpV(ear.tip, ear.base, i / 7), 2.3 + i * 1.24, color, mask);
  }
  // Orient flank markings along the bent spine so they travel with the pose.
  function flank(t, angle, size, color, rosette = false) {
    const tangent = r.nrm(r.sub(b.chest, b.pelvis));
    const up = r.back(b),
      side = r.cross(up, tangent);
    const normal = r.add(r.V(0, 0, 0), up, Math.cos(angle));
    const n = r.add(normal, side, Math.sin(angle));
    const facing = n.y * r.SE + n.z * r.CE;
    if (facing < 0.05) return;
    const center = r.add(r.spine(b, t), n, 13.5);
    const p = r.project(center);
    if (r.depthAt(p.x, p.y, (1 << r.BODY) | (1 << r.TAIL)) > p.depth + 2) return;
    const axis = r.project(tangent);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(axis.y, axis.x) + Math.sin(t * 13) * 0.35);
    ctx.scale(size, size * (0.43 + 0.6 * facing));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-0.92, -0.25);
    ctx.bezierCurveTo(-0.76, -1.12, 0.43, -1.12, 0.65, -0.68);
    ctx.bezierCurveTo(1.52, -0.24, 0.72, 0.46, 0.48, 0.59);
    ctx.bezierCurveTo(-0.36, 1.55, -1.19, 0.7, -0.92, -0.25);
    ctx.fill();
    if (rosette) {
      ctx.fillStyle = '#e5a254';
      ctx.beginPath();
      ctx.ellipse(0.1, 0.15, 0.48, 0.39, -0.6, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }
  if (id === 'bengal') {
    tail('#66311e', true);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        flank(i * 0.29, side * (1.42 + 0.12 * Math.sin(i * 4)), 3.6, '#713315', true);
        flank(i * 0.29 + 0.1, side * (0.7 + 0.1 * Math.sin(i * 4)), 3.2, '#713315', i % 2 === 0);
      }
    }
    for (const az of [-0.38, 0, 0.38]) face(az, 0.85, 1.8, 6, '#713315');
    return;
  }
  if (id === 'maine') {
    spot(r.lerpV(b.chest, b.neck, 0.65), 13, '#f1c89a', 1 << r.BODY);
    face(0, -0.53, 18, 10, '#ffe3b8');
    return;
  }
  if (id === 'tuxedo' || id === 'calico') {
    const tri = id === 'calico';
    tail(dark);
    flank(0.04, 0.04, 15, dark);
    flank(0.12, -1.14, 9, dark);
    flank(0.64, -0.68, 14, tri ? ginger : dark);
    flank(0.8, 1.05, 12, dark);
    ear('earL', dark);
    ear('earR', tri ? ginger : dark);
    face(0.8, 0.65, 19, 17, dark);
    face(-0.84, 0.65, 18, 19, tri ? ginger : dark);
    if (tri) face(-1.35, -0.1, 8, 6, dark);
    return;
  }
  tail(dark);
  ear('earL', dark);
  ear('earR', dark);
  if (id === 'siamese') {
    for (const [i, key] of ['legFL', 'legFR', 'legBL', 'legBR'].entries()) {
      const leg = b[key];
      for (const p of [leg.paw, leg.foot, r.lerpV(leg.foot, leg.toe, 0.6)])
        spot(p, 5.6, dark, 1 << (i + 1));
    }
    face(0, -0.12, 32, 24, dark);
    face(0, 0.5, 14, 13, dark);
  } else {
    face(0.86, 0.28, 17, 24, dark);
    face(-0.86, 0.28, 17, 24, dark);
    face(0, -0.43, 16, 13, '#fff8ef');
  }
}

// Smaller rounded ears for the British Shorthair, pointed tufts for the Maine Coon.
// Rotate about the base with the normal ear animation, including slow sleep poses.
function ears(tuft) {
  return (side, pose) => {
    const h = tuft ? 35 : 18;
    return Array.from({ length: 10 }, (_, i) => {
      const t = i / 9,
        pitch = -pose.pitch * (1 - t),
        spread = -pose.splay * (1 - t);
      const dy = h * (1 - t) * Math.cos(pitch);
      const width = tuft ? 0.72 + 11 * Math.pow(t, 1.18) : 2 + 9 * Math.sqrt(t);
      return {
        x: side * (15 - dy * Math.sin(spread)),
        y: 15 + dy * Math.cos(spread),
        z: -2 + h * (1 - t) * Math.sin(pitch),
        hw: width,
        hh: 1.2 + 2 * t,
        th: width * 0.83,
        a: pitch,
        b: side * spread,
      };
    });
  };
}

registerCoat('white', '#edeef7', '#a6aabd', '#6bc7cf');
registerCoat('tabby', '#b49371', '#765138', '#c4e181', { stripe: '#553a2c' });
registerCoat('tuxedo', '#fffaf0', '#98929a', '#e9bb53', { paint: markings });
registerCoat('calico', '#fff6de', '#cd986a', '#acd976', { paint: markings });
registerCoat('british', '#8291aa', '#505f79', '#ffbf4b', {
  head: 0.9,
  dim: { skull: [25, 23, 22], tailR1: 3.5 },
  ears: ears(false),
});
registerCoat('american', '#c5cdd7', '#657283', '#92ddae', {
  stripe: '#45505f',
  dim: { skull: [27, 21, 22] },
});
registerCoat('siamese', '#f6dfbc', '#cc9f79', '#78d9ff', { paint: markings });
registerCoat('ragdoll', '#f5e9da', '#ae9183', '#67bcff', {
  paint: markings,
  dim: { tailR0: 7, tailR1: 5.8, skull: [27, 22, 22] },
});
registerCoat('maine', '#996548', '#573420', '#ffdc88', {
  paint: markings,
  stripe: '#593628',
  ears: ears(true),
  body: { chest: [17, 19] },
  dim: { tailR0: 8, tailR1: 5, tailLen: 62, skull: [27, 22, 22] },
});
registerCoat('bengal', '#ecae55', '#a3662c', '#bed77b', { paint: markings });

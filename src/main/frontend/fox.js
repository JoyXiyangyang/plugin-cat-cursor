// The fox uses the canine gait, with its own ears, muzzle and brush.
const foxWhite = '#fff3da';
const foxInk = '#472a2b';
const foxMuzzle = [
  { x: 0, y: -7, z: 12, r: [14, 9, 10] },
  { x: 0, y: -8, z: 21, r: [9, 7, 9] },
  { x: 0, y: -7, z: 29, r: [5, 4.8, 6] },
  { x: 0, y: -5, z: 33, r: [3.8, 3, 3.2] },
];

function foxEars(side, { pitch, splay }) {
  const angle = -pitch * 0.75;
  return Array.from({ length: 11 }, (_, i) => {
    const t = i / 10;
    const h = (1 - t) * 26;
    return {
      x: side * (14 + h * (0.23 - Math.sin(splay))),
      y: 12 + h * Math.cos(angle),
      z: -3 + h * Math.sin(angle),
      hw: 1.5 + 10 * t,
      hh: 2.25,
      th: 1.4 + 4.8 * t,
      a: angle,
      b: side * (splay - 0.22),
    };
  });
}

function foxBrush(bones) {
  return bones.tail.map((p, i, tail) => {
    const t = i / (tail.length - 1);
    const radius = 4 + 6.7 * Math.sin(Math.PI * t) - 1.5 * t;
    return { p, r: radius };
  });
}

function paintFox(ctx, b, pose, r) {
  // Hide markings on the far side when the animal turns over.
  function patch(point, radius, color, mask) {
    const p = r.project(point);
    if (r.depthAt(p.x, p.y, mask) > p.depth + radius) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, r.TAU);
    ctx.fill();
  }
  const tail = foxBrush(b);
  for (const { p, r: radius } of tail.slice(-4))
    patch(p, radius + 1.6, foxWhite, 1 << r.TAIL);
  for (const [i, key] of ['legFL', 'legFR', 'legBL', 'legBR'].entries()) {
    const leg = b[key];
    for (const point of [leg.paw, leg.foot, r.lerpV(leg.foot, leg.toe, 0.6)])
      patch(point, 6.2, foxInk, 1 << (i + 1));
  }
  const forward = r.nrm(r.sub(b.chest, b.pelvis));
  const bib = r.add(r.add(b.chest, forward, 10), r.back(b), -5);
  patch(bib, 10, foxWhite, 1 << r.BODY);
  patch(r.lerpV(bib, b.neck, 0.5), 10.5, foxWhite, 1 << r.BODY);
  for (const [ear, part] of [[b.earL, r.EARL], [b.earR, r.EARR]]) {
    for (let i = 0; i <= 6; i++)
      patch(r.lerpV(ear.tip, ear.base, i / 20), 3.1 + i * 0.5, foxInk, 1 << part);
  }
  const facing = b.headAxes.z.y * r.SE + b.headAxes.z.z * r.CE;
  if (facing < -0.72) return;
  function face(x, y, z, rx, ry, rz, color) {
    const p = r.project(r.hp(b, x, y, z));
    if (r.depthAt(p.x, p.y, 0) > p.depth + Math.max(rx, ry, rz) + 1) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    r.lump(ctx, b, x, y, z, rx, ry, rz);
    ctx.fill();
  }
  for (const side of [-1, 1]) face(side * 12, -10, 12, 12, 7.7, 9, foxWhite);
  face(0, -10, 18, 14, 7.5, 10, foxWhite);
  face(0, -9, 26, 8, 5, 8, foxWhite);
  face(0, -5, 33, 4, 3.1, 3.4, foxInk);
}

CatRig.addAnimal('fox', {
  kind: 'dog',
  head: 0.88,
  mouth: false,
  ears: foxEars,
  skull: () => [foxMuzzle],
  lumps: (bones) => [foxBrush(bones)],
  paint: paintFox,
  dim: { skull: [25, 20, 21], tailLen: 49, tailR0: 4.5, tailR1: 2.2, eyeEl: 0.2, eyeR: 5 },
  coats: {
    fox: {
      ...CatRig.COATS.dog,
      animal: 'fox',
      label: 'Red fox',
      fur: '#e56b2c',
      rim: '#ae491d',
      pupil: '#291923',
    },
  },
});

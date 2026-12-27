function drawPet(ctx, pose, options) {
  // The engine's internal rims are drawn over the finished coat, even over
  // contrasting patches and eyes. Keep the original ink highlights on black.
  return CatRig.draw(ctx, pose, { ...options, rim: CatRig.coat === 'black' });
}

// The rabbit's skull hook stores the ear bend. The engine normally runs it
// after solving the ear tips, leaving those tips one animation frame behind.
const rabbitRig = CatRig.ANIMALS.rabbit;
const fitRabbit = rabbitRig.pose;
rabbitRig.pose = (pose, r) => {
  const fitted = fitRabbit(pose, r);
  rabbitRig.skull(fitted, r);
  return fitted;
};

// Paint inside the existing silhouette clip, underneath the animal's markings.
// The chin casts a diffuse shadow only when the head is in front of the chest.
function shadeChin(ctx, bones, r) {
  const head = r.project(bones.head);
  const chest = r.project(bones.chest);
  const dx = chest.x - head.x;
  const dy = chest.y - head.y;
  const strength = r.smooth(head.depth - chest.depth, -4, 8) * r.smooth(Math.hypot(dx, dy), 4, 16);
  if (!strength) return;

  const radius = r.DIM.skull[1] * r.len(bones.headAxes.y);
  ctx.save();
  ctx.beginPath();
  r.lump(ctx, bones, 0, 0, 0, ...r.DIM.skull);
  ctx.translate(head.x, head.y);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.translate(radius, 0);
  ctx.scale(radius * 0.75, radius * 1.24);
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, 'rgba(49, 31, 53, 0.12)');
  shade.addColorStop(1, 'rgba(49, 31, 53, 0)');
  ctx.globalAlpha *= strength;
  ctx.fillStyle = shade;
  ctx.rect(-1, -1, 2, 2);
  ctx.fill('evenodd');
  ctx.restore();
}

// From behind, shade the underside in the animal's own frame, including rolls.
function shadeBack(ctx, bones, r, body) {
  const hip = r.project(bones.pelvis);
  const up = r.project(r.back(bones));
  const strength = r.smooth(hip.depth - r.project(bones.chest).depth, 0, 16);
  const length = Math.hypot(up.x, up.y);
  if (!strength || length < 0.01) return;
  const radius = r.mix(...body.pelvis, r.up(bones));
  const dx = (up.x * radius) / length;
  const dy = (up.y * radius) / length;
  const shade = ctx.createLinearGradient(hip.x + dx, hip.y + dy, hip.x - dx, hip.y - dy);
  shade.addColorStop(0.34, 'rgba(49, 31, 53, 0)');
  shade.addColorStop(1, 'rgba(49, 31, 53, 0.09)');
  ctx.save();
  ctx.globalAlpha *= strength * length;
  ctx.fillStyle = shade;
  ctx.fillRect(-150, -150, 300, 300);
  ctx.restore();
}

for (const rig of Object.values(CatRig.ANIMALS)) {
  const paint = rig.paint;
  rig.paint = (ctx, bones, pose, r, style) => {
    if (style.coat !== CatRig.COATS.black) {
      shadeBack(ctx, bones, r, rig.body);
      shadeChin(ctx, bones, r);
    }
    paint?.(ctx, bones, pose, r, style);
  };
}

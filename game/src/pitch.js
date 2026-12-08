// The pitch: its geometry in canvas pixels, and how it is drawn. The canvas
// is 1280x720; the pitch sits inside a ring of stands, so the crowd frames
// the game and the scoreboard sits above the top touchline.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = {
  left: 96,
  top: 104,
  right: 1184,
  bottom: 648,
  goalHalf: 76,
  goalDepth: 30,
};
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.cx = (PITCH.left + PITCH.right) / 2;
PITCH.cy = (PITCH.top + PITCH.bottom) / 2;

export const GOALS = {
  red: { x: PITCH.left, cy: PITCH.cy, half: PITCH.goalHalf, depth: PITCH.goalDepth },
  blue: { x: PITCH.right, cy: PITCH.cy, half: PITCH.goalHalf, depth: PITCH.goalDepth },
};

/** Is (x, y) inside the goal mouth of the goal at `goalX`? */
export function inGoalMouth(x, y, goalX) {
  const goal = goalX < PITCH.cx ? GOALS.red : GOALS.blue;
  return Math.abs(y - goal.cy) < goal.half - 6;
}

/** Clamp a point to the pitch, bouncing off the touchlines and goal lines. */
export function clampToPitch(x, y, radius) {
  return {
    x: Math.min(PITCH.right - radius, Math.max(PITCH.left + radius, x)),
    y: Math.min(PITCH.bottom - radius, Math.max(PITCH.top + radius, y)),
  };
}

function stripe(ctx, x, y, w, h, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
}

/** Draw the stands, the striped grass and every painted line. */
export function drawPitch(ctx, time) {
  // Night stands: a dark ring with two tiers and a running track glow.
  ctx.fillStyle = '#101c2e';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#16283f';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = '#0c1624';
  ctx.fillRect(0, 668, VIEW.width, 52);
  ctx.strokeStyle = '#2b4a6b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(VIEW.width, 64);
  ctx.moveTo(0, 668);
  ctx.lineTo(VIEW.width, 668);
  ctx.stroke();

  // Mown stripes, alternating light and dark green.
  const stripes = 10;
  const stripeWidth = PITCH.width / stripes;
  for (let i = 0; i < stripes; i += 1) {
    stripe(ctx, PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.height, i % 2 === 0 ? '#3f9e4d' : '#379146');
  }

  // A soft floodlight glow that breathes slowly.
  const glow = ctx.createRadialGradient(PITCH.cx, PITCH.cy, 80, PITCH.cx, PITCH.cy, 620);
  glow.addColorStop(0, `rgba(255, 255, 220, ${0.05 + 0.02 * Math.sin(time * 0.7)})`);
  glow.addColorStop(1, 'rgba(255, 255, 220, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);

  // Touchlines and halfway line.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(PITCH.cx, PITCH.top);
  ctx.lineTo(PITCH.cx, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes and penalty spots, both ends.
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? PITCH.left : PITCH.right;
    const dir = side < 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), PITCH.cy - 150, 150, 300);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), PITCH.cy - 92, 62, 184);
    ctx.beginPath();
    ctx.arc(x0 + dir * 104, PITCH.cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0, PITCH.cy, 62, side < 0 ? -Math.PI / 2.6 : Math.PI - Math.PI / 2.6, side < 0 ? Math.PI / 2.6 : Math.PI + Math.PI / 2.6);
    ctx.stroke();
  }

  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.left, PITCH.top, 0],
    [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI],
    [PITCH.left, PITCH.bottom, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

/** Draw one goal: white posts, a net that sags, and a shadow on the grass. */
export function drawGoal(ctx, side) {
  const goal = side === 'red' ? GOALS.red : GOALS.blue;
  const dir = side === 'red' ? -1 : 1;
  const x0 = goal.x;
  const x1 = goal.x + dir * goal.depth;
  const top = goal.cy - goal.half;
  const bottom = goal.cy + goal.half;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(Math.min(x0, x1) - 4, top + 6, goal.depth + 8, goal.half * 2);

  // Net: faint grid inside the frame.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= goal.depth; gx += 8) {
    ctx.beginPath();
    ctx.moveTo(x0 + dir * gx, top);
    ctx.lineTo(x0 + dir * gx, bottom);
    ctx.stroke();
  }
  for (let gy = top; gy <= bottom; gy += 12) {
    ctx.beginPath();
    ctx.moveTo(x0, gy);
    ctx.lineTo(x1, gy);
    ctx.stroke();
  }

  // Posts and crossbar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x1, top);
  ctx.lineTo(x1, bottom);
  ctx.lineTo(x0, bottom);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

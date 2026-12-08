// The brains: Harbor Blues chase, press and shoot; the Ember Reds off the
// ball drift into supporting shapes; and the autopilot, a simple stand-in
// for a human, steers the active red player so scripted screenshots and
// tests can play a real match hands-free.
import { PITCH } from './pitch.js';
import { TEAMS, keeperOf, nearestTo } from './teams.js';
import { ballSpeed } from './ball.js';
import { shoot, passBall } from './match.js';
import { blankInput } from './input.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function seek(match, player, tx, ty, dt, sprint, move) {
  move(match, player, tx - player.x, ty - player.y, dt, sprint);
}

/**
 * Drive every player the human does not control: the whole blue team, and
 * the red outfielders who are not active. `move` is the match's own mover,
 * passed in so this module never duplicates movement physics.
 */
export function stepTeamAI(match, dt, move) {
  const ball = match.ball;
  const carrier = ball.owner;

  for (const p of match.players) {
    if (p.role === 'keeper') continue;
    if (p.team === 'red' && p === match.active) continue;
    if (carrier === p) {
      driveCarrier(match, p, dt, move);
      continue;
    }
    if (p.team === 'blue') driveBlue(match, p, dt, move);
    else driveRedSupport(match, p, dt, move);
  }
}

function driveCarrier(match, p, dt, move) {
  const ball = match.ball;
  const team = TEAMS[p.team];
  const goalX = team.oppGoalX;
  const distToGoal = Math.hypot(goalX - p.x, PITCH.cy - p.y);
  // Shoot once in range and roughly central; nearer the goal, the sooner.
  if (distToGoal < 300 && Math.abs(p.y - PITCH.cy) < 150) {
    if (p.team === 'blue' || p === match.active) {
      match.shootCharge = 0.45 + match.rng() * 0.25;
      shoot(match, p);
      match.shootCharge = 0;
      return;
    }
  }
  // Dribble at the goal with a little weave; pass if two defenders close in.
  let pressers = 0;
  for (const f of match.players) {
    if (f.team !== p.team && Math.hypot(f.x - p.x, f.y - p.y) < 46) pressers += 1;
  }
  if (pressers >= 2 && match.rng() < dt * 2.5) {
    passBall(match, p, null);
    return;
  }
  const weave = Math.sin(match.time * 1.7 + p.number) * 46;
  const tx = goalX + (team.attackDir * -1) * 0;
  seek(match, p, tx, PITCH.cy + weave * 0.4, dt, distToGoal > 420, move);
}

function driveBlue(match, p, dt, move) {
  const ball = match.ball;
  const carrier = ball.owner;
  if (!carrier) {
    // Loose ball: the nearest blue hunts it, the rest hold a pressing shape.
    const nearest = nearestTo(match.players, 'blue', ball.x, ball.y);
    if (p === nearest) {
      seek(match, p, ball.x + ball.vx * 0.25, ball.y + ball.vy * 0.25, dt, true, move);
    } else {
      const sx = clamp(p.homeX + (ball.x - PITCH.cx) * 0.3, PITCH.left + 40, PITCH.right - 40);
      const sy = clamp(p.homeY + (ball.y - PITCH.cy) * 0.35, PITCH.top + 40, PITCH.bottom - 40);
      seek(match, p, sx, sy, dt, false, move);
    }
    return;
  }
  if (carrier.team === 'red') {
    // Press: the two nearest blues close down, the rest drop goal-side.
    const d = Math.hypot(carrier.x - p.x, carrier.y - p.y);
    const blues = match.players.filter((q) => q.team === 'blue' && q.role !== 'keeper' && q !== carrier);
    blues.sort((a, b) => Math.hypot(carrier.x - a.x, carrier.y - a.y) - Math.hypot(carrier.x - b.x, carrier.y - b.y));
    if (blues[0] === p || blues[1] === p) {
      seek(match, p, carrier.x, carrier.y, dt, d > 120, move);
    } else {
      const gx = PITCH.left + (PITCH.right - PITCH.left) * 0.35;
      seek(match, p, clamp(p.homeX * 0.6 + gx * 0.4, PITCH.left + 40, PITCH.right - 40), clamp(p.homeY + (ball.y - PITCH.cy) * 0.3, PITCH.top + 40, PITCH.bottom - 40), dt, false, move);
    }
    return;
  }
  // Blue have it: offer a forward passing lane.
  const tx = clamp(p.homeX + 130, PITCH.left + 40, PITCH.right - 40);
  const ty = clamp(p.homeY + (ball.y - PITCH.cy) * 0.25, PITCH.top + 40, PITCH.bottom - 40);
  seek(match, p, tx, ty, dt, false, move);
}

function driveRedSupport(match, p, dt, move) {
  const ball = match.ball;
  const carrier = ball.owner;
  if (!carrier) {
    const nearest = nearestTo(match.players, 'red', ball.x, ball.y);
    if (p === nearest && p !== match.active) {
      seek(match, p, ball.x + ball.vx * 0.25, ball.y + ball.vy * 0.25, dt, true, move);
      return;
    }
  }
  // Otherwise hold a shape that shifts toward the ball and up the pitch.
  const shiftX = (ball.x - PITCH.cx) * 0.32;
  const shiftY = (ball.y - PITCH.cy) * 0.3;
  const push = carrier && carrier.team === 'red' ? 46 : 0;
  const tx = clamp(p.homeX + shiftX + push, PITCH.left + 40, PITCH.right - 40);
  const ty = clamp(p.homeY + shiftY, PITCH.top + 40, PITCH.bottom - 40);
  seek(match, p, tx, ty, dt, false, move);
}

/**
 * A stand-in human for scripted play: chase the ball, dribble at goal,
 * shoot in range, pass when crowded. Returns a fresh input object.
 */
export function autopilotInput(match) {
  const input = blankInput();
  const ball = match.ball;
  const active = match.active;
  if (!active || match.phase !== 'play') return input;
  const carrier = ball.owner;
  if (carrier === active) {
    const distToGoal = Math.hypot(PITCH.right - active.x, PITCH.cy - active.y);
    if (distToGoal < 300 && Math.abs(active.y - PITCH.cy) < 160) {
      input.shootHeld = true;
      return input;
    }
    let pressers = 0;
    for (const f of match.players) {
      if (f.team === 'blue' && Math.hypot(f.x - active.x, f.y - active.y) < 44) pressers += 1;
    }
    if (pressers >= 2) {
      input.passPressed = true;
      return input;
    }
    input.right = true;
    if (active.y < PITCH.cy - 30) input.down = true;
    if (active.y > PITCH.cy + 30) input.up = true;
    if (distToGoal > 500) input.sprint = true;
    return input;
  }
  if (carrier && carrier.team === 'blue') {
    // Chase the carrier.
    input.right = carrier.x > active.x + 8;
    input.left = carrier.x < active.x - 8;
    input.down = carrier.y > active.y + 8;
    input.up = carrier.y < active.y - 8;
    input.sprint = Math.hypot(carrier.x - active.x, carrier.y - active.y) > 140;
    return input;
  }
  // Loose ball: run at it.
  input.right = ball.x > active.x + 8;
  input.left = ball.x < active.x - 8;
  input.down = ball.y > active.y + 8;
  input.up = ball.y < active.y - 8;
  input.sprint = Math.hypot(ball.x - active.x, ball.y - active.y) > 160;
  return input;
}

/** The keeper's opposite number on the other side, for tests. */
export function keeperOfTeam(match, teamId) {
  return keeperOf(match.players, teamId);
}

export { ballSpeed };

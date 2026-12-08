// The match: its state, its clock and its rules. A match lasts 120 real
// seconds, shown as a 90-minute clock, and ends at full time. The state
// machine has four phases — title, play, goal (the celebration), fulltime —
// and every rule the game needs lives here: dribbling, tackling, passing,
// shooting with lift, keeper saves, stamina and kick-offs.
import { makeRng, range } from './rng.js';
import { PITCH, inGoalMouth } from './pitch.js';
import { makeTeams, keeperOf, nearestTo, TEAMS } from './teams.js';
import { makeBall, stepBall, kickBall, resetBall, ballSpeed } from './ball.js';
import { playKick, playWhistle, playGoalCheer, startCrowdBed, stopCrowdBed } from './audio.js';

export const MATCH_REAL_SECONDS = 120;
export const MATCH_MINUTES = 90;
const GOAL_CELEBRATION = 2.8;
const TRAP_SPEED = 430;
const TACKLE_RADIUS = 24;
const STEAL_PER_SECOND = 1.15;
const DRIBBLE_OFFSET = 20;

export function matchMinutes(match) {
  return (match.elapsed / MATCH_REAL_SECONDS) * MATCH_MINUTES;
}

export function clockText(match) {
  const minutes = Math.min(MATCH_MINUTES, matchMinutes(match));
  const whole = Math.floor(minutes);
  const seconds = Math.floor((minutes - whole) * 60);
  return `${String(whole).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function makeCrowd(rng) {
  const dots = [];
  const palette = ['#f5d76e', '#ff6b5e', '#ffffff', '#6fb2ff', '#ff9f43', '#c39bd3', '#48dbb4'];
  for (let i = 0; i < 520; i += 1) {
    const band = rng();
    let x, y;
    if (band < 0.42) { // top stand
      x = range(rng, 8, 1272);
      y = range(rng, 8, 56);
    } else if (band < 0.84) { // bottom stand
      x = range(rng, 8, 1272);
      y = range(rng, 676, 712);
    } else if (band < 0.92) { // left stand
      x = range(rng, 8, 84);
      y = range(rng, 112, 640);
    } else { // right stand
      x = range(rng, 1196, 1272);
      y = range(rng, 112, 640);
    }
    dots.push({ x, y, colour: palette[Math.floor(rng() * palette.length)], phase: rng() * Math.PI * 2, size: 4 + rng() * 3.5 });
  }
  return dots;
}

export function createMatch(seed) {
  const rng = makeRng(seed);
  const players = makeTeams();
  const match = {
    seed,
    rng,
    time: 0,
    elapsed: 0,
    phase: 'title',
    phaseTimer: 0,
    score: { red: 0, blue: 0 },
    players,
    ball: makeBall(),
    active: players.find((p) => p.team === 'red' && p.role === 'midfield'),
    crowdDots: makeCrowd(rng),
    crowd: 0.12,
    goalScorer: null,
    goalMinute: '',
    shootCharge: 0,
    shootHeldPrev: false,
    passTarget: null,
    passFlash: 0,
    stats: { shots: { red: 0, blue: 0 }, passes: { red: 0, blue: 0 }, saves: { red: 0, blue: 0 } },
    events: [],
    started: false,
  };
  return match;
}

/** Reset everyone to their home spots and put the ball on the centre spot. */
export function kickoff(match, kickingTeam) {
  for (const p of match.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = Math.max(p.stamina, 55);
    p.hasBall = false;
    p.kickCooldown = 0;
  }
  resetBall(match.ball);
  const kicker = match.players.find((p) => p.team === kickingTeam && p.role === 'forward');
  kicker.x = PITCH.cx - TEAMS[kickingTeam].attackDir * 26;
  kicker.y = PITCH.cy;
  match.ball.owner = kicker;
  match.ball.lastTouch = kicker;
  kicker.hasBall = true;
  // The human controls the ball carrier when the Reds kick off; otherwise
  // the nearest Red to the ball.
  match.active = kickingTeam === 'red' ? kicker : nearestTo(match.players, 'red', match.ball.x, match.ball.y);
  match.shootCharge = 0;
  match.shootHeldPrev = false;
}

export function startMatch(match) {
  if (match.phase !== 'title') return;
  match.phase = 'play';
  match.started = true;
  kickoff(match, 'red');
  playWhistle(1);
  match.events.push('kickoff');
}

/** A goal has been scored by `team`; celebrate, then kick off again. */
export function registerGoal(match, team) {
  match.score[team] += 1;
  const scorer = match.ball.lastTouch;
  match.goalScorer = scorer ? `${scorer.name} (${TEAMS[team].short})` : TEAMS[team].name;
  match.goalMinute = clockText(match);
  match.phase = 'goal';
  match.phaseTimer = GOAL_CELEBRATION;
  match.crowd = 1;
  match.events.push(`goal:${team}:${match.goalScorer}:${match.goalMinute}`);
  playGoalCheer();
  startCrowdBed();
}

/** The active player shoots toward the opponent's goal. Power grows with hold. */
export function shoot(match, player) {
  const frac = Math.min(1, match.shootCharge / 0.7);
  const team = TEAMS[player.team];
  const goalX = team.oppGoalX;
  const goalY = PITCH.cy;
  const dx = goalX - player.x;
  const dy = goalY - player.y;
  const len = Math.hypot(dx, dy) || 1;
  // Aim at the far post when shooting from an angle, near post when central.
  const aimY = goalY + (player.y < PITCH.cy ? -44 : 44) * (0.4 + 0.6 * frac);
  const power = 430 + 640 * frac;
  const lift = 120 + 480 * frac;
  kickBall(match.ball, player.x, player.y, goalX - player.x, aimY - player.y, power, lift);
  match.ball.lastTouch = player;
  player.hasBall = false;
  player.kickCooldown = 0.35;
  match.stats.shots[player.team] += 1;
  playKick(true);
  match.events.push(`shot:${player.team}:${player.name}:${Math.round(power)}`);
}

/** Pass to a teammate: the best one in the direction the player faces. */
export function passBall(match, player, targetPoint) {
  const mates = match.players.filter((p) => p.team === player.team && p !== player);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - player.x;
    const dy = m.y - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    let score = -dist * 0.4;
    if (targetPoint) {
      const tdx = targetPoint.x - player.x;
      const tdy = targetPoint.y - player.y;
      const tlen = Math.hypot(tdx, tdy) || 1;
      score += ((dx * tdx + dy * tdy) / (dist * tlen)) * 320;
      score -= Math.hypot(m.x - targetPoint.x, m.y - targetPoint.y) * 0.6;
    } else {
      score += ((dx * player.faceX + dy * player.faceY) / dist) * 320;
    }
    // Prefer a mate with space around them.
    let nearestFoe = Infinity;
    for (const f of match.players) {
      if (f.team === player.team) continue;
      nearestFoe = Math.min(nearestFoe, Math.hypot(f.x - m.x, f.y - m.y));
    }
    score += Math.min(120, nearestFoe);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (!best) return;
  const dx = best.x - player.x;
  const dy = best.y - player.y;
  const dist = Math.hypot(dx, dy) || 1;
  const lead = 0.35;
  const tx = best.x + best.vx * lead;
  const ty = best.y + best.vy * lead;
  const power = Math.min(560, Math.max(300, dist * 1.7));
  kickBall(match.ball, player.x, player.y, tx - player.x, ty - player.y, power, 0);
  match.ball.lastTouch = player;
  player.hasBall = false;
  player.kickCooldown = 0.25;
  match.passTarget = best;
  match.passFlash = 0.5;
  match.stats.passes[player.team] += 1;
  if (player.team === 'red') match.active = best;
  playKick(false);
  match.events.push(`pass:${player.team}:${player.name}>${best.name}`);
}

function movePlayer(match, player, dx, dy, dt, sprinting) {
  const len = Math.hypot(dx, dy);
  if (len < 0.01) {
    player.vx *= Math.max(0, 1 - 8 * dt);
    player.vy *= Math.max(0, 1 - 8 * dt);
  } else {
    let speed = player.speed * (player.hasBall ? 0.92 : 1);
    if (sprinting && player.stamina > 12) {
      speed *= 1.45;
      player.stamina = Math.max(0, player.stamina - 26 * dt);
    } else {
      player.stamina = Math.min(100, player.stamina + 14 * dt);
    }
    player.vx = (dx / len) * speed;
    player.vy = (dy / len) * speed;
    player.faceX = dx / len;
    player.faceY = dy / len;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const clamped = { x: player.x, y: player.y };
  if (clamped.x < PITCH.left + player.radius) { clamped.x = PITCH.left + player.radius; player.vx = 0; }
  if (clamped.x > PITCH.right - player.radius) { clamped.x = PITCH.right - player.radius; player.vx = 0; }
  if (clamped.y < PITCH.top + player.radius) { clamped.y = PITCH.top + player.radius; player.vy = 0; }
  if (clamped.y > PITCH.bottom - player.radius) { clamped.y = PITCH.bottom - player.radius; player.vy = 0; }
  player.x = clamped.x;
  player.y = clamped.y;
  if (player.kickCooldown > 0) player.kickCooldown -= dt;
}

/** The keeper smothers a slow ball or parries a fast one near his goal. */
function keeperSave(match, keeper, dt) {
  const ball = match.ball;
  if (ball.owner === keeper) return;
  const d = Math.hypot(ball.x - keeper.x, ball.y - keeper.y);
  const goalX = TEAMS[keeper.team].goalX;
  const nearGoal = Math.abs(ball.x - goalX) < 120;
  if (!nearGoal || d > 46 || ball.z > 42) return;
  const speed = ballSpeed(ball);
  if (speed < 300) {
    // Smother it: the keeper owns the ball, then boots it upfield.
    ball.owner = keeper;
    keeper.hasBall = true;
    ball.lastTouch = keeper;
    match.stats.saves[keeper.team] += 1;
    match.events.push(`save:${keeper.team}:${keeper.name}`);
    const dir = TEAMS[keeper.team].attackDir;
    kickBall(ball, keeper.x, keeper.y, dir, (match.rng() - 0.5) * 1.2, 420, 60);
    keeper.hasBall = false;
    match.active = nearestTo(match.players, 'red', ball.x, ball.y);
    playKick(false);
  } else if (match.rng() < dt * 14) {
    // Parry: deflect the shot away from goal.
    const away = keeper.team === 'red' ? 1 : -1;
    ball.vx = away * (260 + match.rng() * 160);
    ball.vy = (match.rng() - 0.5) * 520;
    ball.vz = 160;
    match.stats.saves[keeper.team] += 1;
    match.events.push(`save:${keeper.team}:${keeper.name}:parry`);
    playKick(true);
  }
}

function trapAndTackle(match, dt) {
  const ball = match.ball;
  for (const p of match.players) {
    if (p.kickCooldown > 0) continue;
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d > p.radius + 12) continue;
    if (ball.owner === null && ballSpeed(ball) < TRAP_SPEED && ball.z < 26) {
      ball.owner = p;
      p.hasBall = true;
      ball.lastTouch = p;
      if (p.team === 'red') match.active = p;
      return;
    }
    if (ball.owner && ball.owner.team !== p.team && ball.owner === match.ball.owner) {
      // A tackle: the defender wins the ball outright some of the time.
      if (match.rng() < STEAL_PER_SECOND * dt) {
        const old = ball.owner;
        old.hasBall = false;
        ball.owner = p;
        p.hasBall = true;
        ball.lastTouch = p;
        if (p.team === 'red') match.active = p;
        match.events.push(`tackle:${p.team}:${p.name}`);
        playKick(false);
        return;
      }
      // Otherwise the carrier is jostled and the ball can squirt loose.
      if (match.rng() < 0.5 * dt) {
        ball.owner.hasBall = false;
        ball.owner = null;
        ball.vx = (match.rng() - 0.5) * 260;
        ball.vy = (match.rng() - 0.5) * 260;
      }
    }
  }
}

function stepPlay(match, input, dt) {
  match.elapsed += dt;
  if (match.elapsed >= MATCH_REAL_SECONDS) {
    match.elapsed = MATCH_REAL_SECONDS;
    match.phase = 'fulltime';
    match.phaseTimer = 0;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.events.push(`fulltime:${match.score.red}-${match.score.blue}`);
    playWhistle(3);
    stopCrowdBed();
    return;
  }
  match.crowd = Math.max(0.12, match.crowd - dt * 0.06);
  if (match.passFlash > 0) match.passFlash -= dt;

  // The human player: the active red outfielder.
  const active = match.active;
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (active && active.role !== 'keeper') movePlayer(match, active, mx, my, dt, input.sprint);

  // Shooting: hold Space to charge, release to shoot.
  if (active && active.hasBall) {
    if (input.shootHeld) {
      match.shootCharge = Math.min(0.7, match.shootCharge + dt);
      match.shootHeldPrev = true;
    } else if (match.shootHeldPrev) {
      shoot(match, active);
      match.shootCharge = 0;
      match.shootHeldPrev = false;
    }
    if (input.passPressed) {
      passBall(match, active, input.mouseClicked ? { x: input.mouseX, y: input.mouseY } : null);
    }
  } else {
    match.shootCharge = 0;
    match.shootHeldPrev = false;
  }
  if (input.switchPressed) {
    const mates = match.players.filter((p) => p.team === 'red' && p.role !== 'keeper' && p !== match.active);
    if (mates.length > 0) {
      match.active = mates.reduce((a, b) => {
        const da = Math.hypot(a.x - match.ball.x, a.y - match.ball.y);
        const db = Math.hypot(b.x - match.ball.x, b.y - match.ball.y);
        return da < db ? a : b;
      });
    }
  }
  if (input.mouseClicked && match.ball.owner && match.ball.owner.team === 'red') {
    // Clicking the pitch passes toward the click.
    passBall(match, match.ball.owner, { x: input.mouseX, y: input.mouseY });
  }

  // The ball follows its owner, or rolls free.
  const ball = match.ball;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.faceX * DRIBBLE_OFFSET;
    ball.y = o.y + o.faceY * DRIBBLE_OFFSET;
    ball.vx = o.vx;
    ball.vy = o.vy;
    ball.z = 0;
    // Carrying the ball over the line counts, just like a shot.
    if (ball.x - 9 < PITCH.left && inGoalMouth(ball.x, ball.y, PITCH.left)) {
      registerGoal(match, 'blue');
      return;
    }
    if (ball.x + 9 > PITCH.right && inGoalMouth(ball.x, ball.y, PITCH.right)) {
      registerGoal(match, 'red');
      return;
    }
  } else {
    const result = stepBall(ball, dt);
    if (result === 'red-goal') {
      registerGoal(match, 'red');
      return;
    }
    if (result === 'blue-goal') {
      registerGoal(match, 'blue');
      return;
    }
  }

  trapAndTackle(match, dt);

  // Keepers stay home and guard their line.
  for (const teamId of ['red', 'blue']) {
    const keeper = keeperOf(match.players, teamId);
    const dir = TEAMS[teamId].attackDir;
    const homeX = TEAMS[teamId].goalX + dir * 34;
    const targetY = Math.max(PITCH.cy - 70, Math.min(PITCH.cy + 70, ball.y));
    const rush = Math.abs(ball.x - TEAMS[teamId].goalX) < 150 ? 26 : 0;
    movePlayer(match, keeper, homeX + dir * rush - keeper.x, targetY - keeper.y, dt, false);
    keeperSave(match, keeper, dt);
  }

  // Everyone else is driven by the AI (see ai.js, imported lazily to avoid a cycle).
  stepTeamAI(match, dt);
}

// stepTeamAI lives in ai.js; it is wired in by main.js through this hook so
// match.js never imports the AI module (the AI needs the match rules).
let teamAIStep = () => {};
export function setTeamAI(fn) {
  teamAIStep = fn;
}
function stepTeamAI(match, dt) {
  teamAIStep(match, dt, movePlayer);
}

export function stepMatch(match, input, dt) {
  match.time += dt;
  if (match.phase === 'title') {
    if (input.confirmPressed || input.mouseClicked) {
      playWhistle(0);
      startMatch(match);
    }
    return;
  }
  if (match.phase === 'play') {
    stepPlay(match, input, dt);
    return;
  }
  if (match.phase === 'goal') {
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) {
      stopCrowdBed();
      const conceding = match.goalScorer && match.goalScorer.includes('EMBER') ? 'blue' : 'red';
      kickoff(match, conceding);
      match.phase = 'play';
      playWhistle(1);
    }
    return;
  }
  if (match.phase === 'fulltime') {
    if (input.restartPressed || input.confirmPressed || input.mouseClicked) {
      const seed = match.seed;
      const fresh = createMatch(seed);
      Object.keys(match).forEach((k) => delete match[k]);
      Object.assign(match, fresh);
      startMatch(match);
    }
  }
}

// Everything the eye sees: the crowd, the pitch, the players and the ball,
// the scoreboard and clock, and the title, goal and full-time screens. All
// drawing reads the match state only, so the same frame can be replayed.
import { VIEW, PITCH, drawPitch, drawGoal } from './pitch.js';
import { TEAMS } from './teams.js';
import { clockText, matchMinutes } from './match.js';
import { BALL_RADIUS } from './ball.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_GOAL = 'goal';
export const SCREEN_OVER = 'fulltime';
const GOAL_CELEBRATION = 2.8;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, match) {
  const excitement = match.crowd;
  for (const dot of match.crowdDots) {
    const jump = excitement > 0.4 ? Math.abs(Math.sin(match.time * 9 + dot.phase)) * 7 * excitement : Math.sin(match.time * 1.4 + dot.phase) * 0.8;
    ctx.fillStyle = dot.colour;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - jump, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  const w = 460;
  const h = 52;
  const x = VIEW.width / 2 - w / 2;
  const y = 6;
  ctx.fillStyle = 'rgba(8, 18, 32, 0.88)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ff6b5e';
  ctx.fillText('EMBER', x + 78, y + h / 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${match.score.red}  –  ${match.score.blue}`, x + w / 2, y + h / 2 + 1);
  ctx.fillStyle = '#6fb2ff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('HARBOR', x + w - 78, y + h / 2);

  // Clock chip, right of the score.
  const cx = x + w + 14;
  ctx.fillStyle = 'rgba(8, 18, 32, 0.88)';
  roundRect(ctx, cx, y, 108, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${clockText(match)}'`, cx + 54, y + h / 2 + 1);

  // Shots tally, left of the score.
  const sx = x - 122;
  ctx.fillStyle = 'rgba(8, 18, 32, 0.88)';
  roundRect(ctx, sx, y, 108, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SHOTS', sx + 54, y + 15);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${match.stats.shots.red} – ${match.stats.shots.blue}`, sx + 54, y + 36);
}

function drawPlayer(ctx, match, p) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 10, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body: shirt circle with trim ring, shorts hint and head.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = team.skin[p.number % team.skin.length];
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.faceX * 12, p.y + p.faceY * 12);
  ctx.stroke();

  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 6);

  // The active player gets a ring, a marker and a stamina arc.
  if (match.active === p && match.phase === 'play') {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.radius - 16);
    ctx.lineTo(p.x - 7, p.y - p.radius - 26);
    ctx.lineTo(p.x + 7, p.y - p.radius - 26);
    ctx.closePath();
    ctx.fill();
    // Stamina arc under the player.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = p.stamina > 30 ? '#7dff8a' : '#ff5d5d';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 11, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2);
    ctx.stroke();
  }

  // The pass target flashes.
  if (match.passTarget === p && match.passFlash > 0) {
    ctx.strokeStyle = `rgba(255, 210, 62, ${Math.min(1, match.passFlash * 2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Name tag for the ball carrier.
  if (match.ball.owner === p) {
    ctx.fillStyle = 'rgba(8, 18, 32, 0.8)';
    const label = `${p.name} ${p.number}`;
    ctx.font = 'bold 12px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 12;
    roundRect(ctx, p.x - w / 2, p.y - p.radius - 44, w, 18, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, p.x, p.y - p.radius - 35);
  }
}

function drawBall(ctx, match) {
  const ball = match.ball;
  const liftScale = 1 + ball.z / 260;
  // Shadow stays on the grass and shrinks as the ball rises.
  const shadowR = BALL_RADIUS * (1 - Math.min(0.45, ball.z / 600));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 7, shadowR + 2, shadowR * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x;
  const by = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, BALL_RADIUS * liftScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Pentagon patches so the ball reads at speed.
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(bx, by, 3.2 * liftScale, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + match.time * 2;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * 6.4 * liftScale, by + Math.sin(a) * 6.4 * liftScale, 1.8 * liftScale, 0, Math.PI * 2);
    ctx.fill();
  }
  // Motion trail when it flies.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 380) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
    ctx.lineTo(bx - (ball.vx / speed) * 8, by - (ball.vy / speed) * 8);
    ctx.stroke();
  }
}

function drawShootMeter(ctx, match) {
  if (match.shootCharge <= 0.02) return;
  const active = match.active;
  if (!active) return;
  const w = 90;
  const h = 10;
  const x = active.x - w / 2;
  const y = active.y - active.radius - 58;
  ctx.fillStyle = 'rgba(8, 18, 32, 0.85)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  const frac = match.shootCharge / 0.7;
  ctx.fillStyle = frac < 0.5 ? '#7dff8a' : frac < 0.8 ? '#ffd23e' : '#ff5d5d';
  roundRect(ctx, x, y, w * frac, h, 4);
  ctx.fill();
}

function drawHud(ctx, match) {
  // Bottom-left: stamina and sprint hint.
  const active = match.active;
  ctx.fillStyle = 'rgba(8, 18, 32, 0.85)';
  roundRect(ctx, 12, VIEW.height - 44, 250, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPRINT  SHIFT', 24, VIEW.height - 28);
  if (active) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(128, VIEW.height - 34, 110, 10);
    ctx.fillStyle = active.stamina > 30 ? '#7dff8a' : '#ff5d5d';
    ctx.fillRect(128, VIEW.height - 34, 110 * (active.stamina / 100), 10);
  }
  // Bottom-right: controls.
  ctx.fillStyle = 'rgba(8, 18, 32, 0.85)';
  roundRect(ctx, VIEW.width - 372, VIEW.height - 44, 360, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('WASD MOVE  ·  SPACE SHOOT  ·  X / CLICK PASS  ·  SHIFT SPRINT', VIEW.width - 192, VIEW.height - 28);
}

function drawGoalBanner(ctx, match) {
  const pop = 1 + 0.12 * Math.sin(Math.min(1, (GOAL_CELEBRATION - match.phaseTimer) * 4) * Math.PI);
  ctx.save();
  ctx.translate(VIEW.width / 2, 300);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(8, 18, 32, 0.82)';
  roundRect(ctx, -300, -62, 600, 124, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, -14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${match.goalScorer}  ·  ${match.goalMinute}'`, 0, 34);
  ctx.restore();
}

function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(6, 14, 26, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('★  A 90-MINUTE ARCADE DERBY  ★', VIEW.width / 2, 150);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('SUNSET', VIEW.width / 2, 250);
  ctx.fillStyle = '#ff6b5e';
  ctx.fillText('STRIKERS', VIEW.width / 2, 340);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('EMBER REDS', VIEW.width / 2 - 210, 440);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('VS', VIEW.width / 2, 440);
  ctx.fillStyle = '#6fb2ff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('HARBOR BLUES', VIEW.width / 2 + 210, 440);

  ctx.fillStyle = '#dfe9f5';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('You are the Reds. Dribble, pass, charge a shot — first to outscore Harbor in 90 minutes wins.', VIEW.width / 2, 500);
  ctx.fillText('Move with WASD or arrows · Hold SPACE to charge a rising shot · X or click to pass · SHIFT to sprint', VIEW.width / 2, 534);
  ctx.fillText('Stamina drains when you sprint. The keeper dives; the crowd remembers every goal.', VIEW.width / 2, 566);

  const pulse = 0.65 + 0.35 * Math.sin(match.time * 4);
  ctx.fillStyle = `rgba(255, 210, 62, ${pulse})`;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', VIEW.width / 2, 632);
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(6, 14, 26, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const { red, blue } = match.score;
  const verdict = red > blue ? 'EMBER REDS WIN!' : blue > red ? 'HARBOR BLUES WIN!' : 'A HARD-FOUGHT DRAW';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.fillText(`${red} – ${blue}`, VIEW.width / 2, 280);
  ctx.fillStyle = red === blue ? '#ffffff' : red > blue ? '#ff6b5e' : '#6fb2ff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(verdict, VIEW.width / 2, 360);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`Shots  ${match.stats.shots.red} – ${match.stats.shots.blue}      Passes  ${match.stats.passes.red} – ${match.stats.passes.blue}      Saves  ${match.stats.saves.red} – ${match.stats.saves.blue}`, VIEW.width / 2, 430);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('The derby is over — but the crowd wants a rematch.', VIEW.width / 2, 480);
  const pulse = 0.65 + 0.35 * Math.sin(match.time * 4);
  ctx.fillStyle = `rgba(255, 210, 62, ${pulse})`;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', VIEW.width / 2, 560);
}

/** Draw the whole frame for the match's current phase. */
export function render(ctx, match) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawCrowd(ctx, match);
  drawPitch(ctx, match.time);
  drawGoal(ctx, 'red');
  drawGoal(ctx, 'blue');
  // Players, furthest up the pitch first so nearer ones overlap.
  const sorted = match.players.slice().sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, match, p);
  drawBall(ctx, match);
  drawShootMeter(ctx, match);
  drawScoreboard(ctx, match);
  if (match.phase === 'play' || match.phase === 'goal') drawHud(ctx, match);
  if (match.phase === 'goal') drawGoalBanner(ctx, match);
  if (match.phase === 'title') drawTitle(ctx, match);
  if (match.phase === 'fulltime') drawFullTime(ctx, match);
}

export { matchMinutes };

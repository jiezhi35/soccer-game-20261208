// The ball: a free body with friction, bounce and lift. A shot lifts it off
// the grass (z), gravity pulls it back, and while it is airborne nobody can
// trap it — so a rising shot beats a keeper who stays on his line.
import { PITCH, inGoalMouth } from './pitch.js';

export const BALL_RADIUS = 9;
const FRICTION = 0.62; // per second, ground roll
const AIR_FRICTION = 0.12;
const GRAVITY = 1500; // px/s^2 on the lift axis
const REST_SPEED = 14; // below this the ball stops dead

export function makeBall() {
  return { x: PITCH.cx, y: PITCH.cy, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

/** Kick the ball from a point in a direction with a speed, optionally lifted. */
export function kickBall(ball, fromX, fromY, dirX, dirY, power, lift) {
  const len = Math.hypot(dirX, dirY) || 1;
  ball.vx = (dirX / len) * power;
  ball.vy = (dirY / len) * power;
  ball.z = 0;
  ball.vz = lift || 0;
  ball.owner = null;
  ball.x = fromX + (dirX / len) * 16;
  ball.y = fromY + (dirY / len) * 16;
}

/**
 * Advance the ball one step. Returns 'red-goal' or 'blue-goal' when it fully
 * crosses a goal line inside the mouth, 'out' when it leaves the pitch
 * anywhere else (a throw-in spot is handed back), otherwise null.
 */
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const drag = ball.z > 1 ? AIR_FRICTION : FRICTION;
  const damp = Math.max(0, 1 - drag * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (ballSpeed(ball) < REST_SPEED && ball.z <= 0) {
    ball.vx = 0;
    ball.vy = 0;
  }
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= GRAVITY * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  // Goal lines: inside the mouth the ball flies in; outside it, it bounces.
  if (ball.x - BALL_RADIUS < PITCH.left) {
    if (inGoalMouth(ball.x, ball.y, PITCH.left) && ball.vx < 0) return 'blue-goal';
    ball.x = PITCH.left + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x + BALL_RADIUS > PITCH.right) {
    if (inGoalMouth(ball.x, ball.y, PITCH.right) && ball.vx > 0) return 'red-goal';
    ball.x = PITCH.right - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y - BALL_RADIUS < PITCH.top) {
    ball.y = PITCH.top + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y + BALL_RADIUS > PITCH.bottom) {
    ball.y = PITCH.bottom - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  return null;
}

/** Put the ball at the centre spot for a kick-off, dead still. */
export function resetBall(ball) {
  ball.x = PITCH.cx;
  ball.y = PITCH.cy;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = null;
}

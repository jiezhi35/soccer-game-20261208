// The screenshot scenes behind ?shot=start|play|goal|end&seed=N. Each one
// plays the real rules forward from a fresh match for a fixed number of
// fixed steps, steered by the autopilot, so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { createMatch, startMatch, stepMatch, clockText, MATCH_REAL_SECONDS } from './match.js';
import { autopilotInput } from './ai.js';
import { blankInput } from './input.js';

const STEP = 1 / 60;
const START_SECONDS = 2.5;
const PLAY_SECONDS = 16;
const GOAL_HUNT_SECONDS = 100;
const END_SECONDS = 8;

function runSteps(match, seconds, pilot) {
  const input = blankInput();
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const driven = pilot ? autopilotInput(match) : input;
    // The autopilot holds Space to charge; the match shoots on release, so
    // release it once the charge is full.
    if (driven.shootHeld && match.shootCharge >= 0.68) driven.shootHeld = false;
    stepMatch(match, driven, STEP);
    if (match.phase === 'fulltime') break;
  }
}

/**
 * Set `match` to the named scene and return the screen to draw over it.
 * Unknown names stage the title, like the game does on a fresh load.
 */
export function stageShot(name, match) {
  if (name === 'play' || name === 'goal' || name === 'end') {
    startMatch(match);
  }
  if (name === 'play') {
    runSteps(match, PLAY_SECONDS, true);
    // If the autopilot scored, let the celebration finish and play on, so
    // this frame shows open play with a scoreline, not the banner.
    if (match.phase === 'goal') runSteps(match, 4.5, true);
    return { screen: 'play' };
  }
  if (name === 'goal') {
    // Hunt for a real goal first: the autopilot plays until someone scores.
    let scored = false;
    for (let t = 0; t < GOAL_HUNT_SECONDS; t += 5) {
      runSteps(match, 5, true);
      if (match.phase === 'goal') {
        scored = true;
        break;
      }
      if (match.phase === 'fulltime') break;
    }
    if (!scored) {
      // Fall back to a scripted finish: put the ball on the goal line with
      // a red striker behind it and let the real rules carry it in.
      const fresh = createMatch(match.seed);
      startMatch(fresh);
      fresh.ball.owner = null;
      fresh.ball.x = 1120;
      fresh.ball.y = 360;
      fresh.ball.vx = 420;
      fresh.ball.vy = 0;
      fresh.ball.lastTouch = fresh.players.find((p) => p.team === 'red' && p.role === 'forward');
      const striker = fresh.players.find((p) => p.team === 'red' && p.role === 'forward');
      striker.x = 1060;
      striker.y = 360;
      Object.keys(match).forEach((k) => delete match[k]);
      Object.assign(match, fresh);
      runSteps(match, 1.2, false);
    }
    // Freeze the celebration mid-banner so the frame shows the goal.
    if (match.phase === 'goal') match.phaseTimer = 1.6;
    return { screen: match.phase === 'goal' ? 'goal' : 'play' };
  }
  if (name === 'end') {
    // Jump the clock to the last seconds, then play out to the whistle.
    match.elapsed = MATCH_REAL_SECONDS - END_SECONDS;
    runSteps(match, END_SECONDS + 1, true);
    if (match.phase !== 'fulltime') {
      match.elapsed = MATCH_REAL_SECONDS;
      match.phase = 'fulltime';
      match.events.push(`fulltime:${match.score.red}-${match.score.blue}`);
    }
    return { screen: 'fulltime' };
  }
  runSteps(match, START_SECONDS, false);
  return { screen: 'title' };
}

export { clockText };

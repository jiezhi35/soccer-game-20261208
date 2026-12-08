// Sunset Strikers: boot, the frame loop and the wiring between the match,
// the AI and the renderer. The page reads ?shot=start|play|goal|end&seed=N
// to stage a deterministic screenshot scene; without it, it opens on the
// title screen and waits for a kick-off.
import { VIEW } from './pitch.js';
import { createMatch, stepMatch, startMatch, setTeamAI } from './match.js';
import { stepTeamAI } from './ai.js';
import { render } from './render.js';
import { makeInput, attachInput, clearEdges } from './input.js';
import { stageShot } from './shots.js';
import { setSoundEnabled } from './audio.js';

setTeamAI(stepTeamAI);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 20261208;
const shot = params.get('shot');
const quiet = params.get('sound') === 'off' || shot !== null;
if (quiet) setSoundEnabled(false);

const match = createMatch(seed);
if (shot) stageShot(shot, match);

const input = makeInput();
attachInput(canvas, input);

// A small handle for play-tests and debugging: the live match, its stepper
// and a way to start from the title screen.
window.SUNSET = {
  match,
  step: (dt) => stepMatch(match, input, dt),
  start: () => startMatch(match),
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  stepMatch(match, input, dt);
  clearEdges(input);
  render(ctx, match);
  requestAnimationFrame(frame);
}
// A staged screenshot scene is frozen: one frame, no real-time loop, so the
// same seed always renders the same pixels.
if (shot) {
  render(ctx, match);
} else {
  requestAnimationFrame(frame);
}

// The two teams: their names, kits and formations. Ember Reds attack to the
// right, Harbor Blues to the left. Each side is five players: a keeper and
// four outfielders in a 1-2-1 shape, with names, numbers and home spots the
// AI drifts back toward when the ball is far away.
import { PITCH } from './pitch.js';

export const TEAMS = {
  red: {
    id: 'red',
    name: 'Ember Reds',
    short: 'EMBER',
    shirt: '#e33f2e',
    trim: '#ffd23e',
    shorts: '#7a130c',
    skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#f2c89b', '#c98d5f'],
    attackDir: 1,
    goalX: PITCH.left,
    oppGoalX: PITCH.right,
  },
  blue: {
    id: 'blue',
    name: 'Harbor Blues',
    short: 'HARBOR',
    shirt: '#2e6fe3',
    trim: '#ffffff',
    shorts: '#122a5c',
    skin: ['#f2c89b', '#8a5a34', '#c98d5f', '#f2c89b', '#8a5a34'],
    attackDir: -1,
    goalX: PITCH.right,
    oppGoalX: PITCH.left,
  },
};

const NAMES = {
  red: ['Ash', 'Rowan', 'Juno', 'Milo', 'Kit'],
  blue: ['Finn', 'Sana', 'Theo', 'Ivy', 'Noor'],
};

// Home spots as fractions of the pitch from the team's own goal line.
const FORMATION = [
  { role: 'keeper', x: 0.04, y: 0.5, number: 1 },
  { role: 'defender', x: 0.26, y: 0.28, number: 2 },
  { role: 'defender', x: 0.26, y: 0.72, number: 3 },
  { role: 'midfield', x: 0.5, y: 0.5, number: 8 },
  { role: 'forward', x: 0.72, y: 0.5, number: 9 },
];

export function makePlayer(team, slot, index) {
  const dir = team.attackDir;
  const fx = slot.x * PITCH.width;
  const x = dir > 0 ? PITCH.left + fx : PITCH.right - fx;
  const y = PITCH.top + slot.y * PITCH.height;
  return {
    team: team.id,
    role: slot.role,
    number: slot.number,
    name: NAMES[team.id][index],
    x,
    y,
    homeX: x,
    homeY: y,
    vx: 0,
    vy: 0,
    faceX: dir,
    faceY: 0,
    stamina: 100,
    speed: slot.role === 'forward' ? 218 : slot.role === 'keeper' ? 190 : 205,
    radius: 15,
    kickCooldown: 0,
    hasBall: false,
  };
}

export function makeTeams() {
  const players = [];
  for (const teamId of ['red', 'blue']) {
    const team = TEAMS[teamId];
    FORMATION.forEach((slot, index) => players.push(makePlayer(team, slot, index)));
  }
  return players;
}

/** The keeper of a team. */
export function keeperOf(players, teamId) {
  return players.find((p) => p.team === teamId && p.role === 'keeper');
}

/** Outfield players of a team. */
export function outfieldOf(players, teamId) {
  return players.filter((p) => p.team === teamId && p.role !== 'keeper');
}

/** The player of a team closest to a point. */
export function nearestTo(players, teamId, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p.team !== teamId) continue;
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

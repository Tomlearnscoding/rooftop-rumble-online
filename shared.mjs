export const TRACKS = [
  { name: 'Signal Rooftops', sky: '#ffe4ad', ground: '#51455d', length: 2450, hills: [430, 1010, 1650], pits: [[690, 790], [1390, 1480]], platforms: [[310, 290, 130], [900, 235, 160], [1220, 315, 140], [1840, 250, 180]] },
  { name: 'Tidal Market', sky: '#a8ebeb', ground: '#23545b', length: 2520, hills: [580, 1280, 1970], pits: [[800, 900], [1580, 1700]], platforms: [[370, 260, 170], [1040, 320, 120], [1450, 230, 190], [2130, 300, 130]] },
  { name: 'Copper Canyon', sky: '#ffc695', ground: '#6a4938', length: 2620, hills: [660, 1340, 2060], pits: [[480, 570], [1090, 1200], [1800, 1880]], platforms: [[250, 310, 150], [800, 250, 170], [1530, 280, 150], [2190, 220, 180]] },
  { name: 'Cloudline Depot', sky: '#c8c6ff', ground: '#454766', length: 2550, hills: [510, 1190, 1850], pits: [[720, 820], [1460, 1540]], platforms: [[220, 260, 140], [980, 220, 180], [1300, 300, 150], [1990, 245, 190]] },
  { name: 'Lunar Laundry', sky: '#161a3b', ground: '#444975', length: 2700, hills: [700, 1450, 2200], pits: [[530, 640], [1120, 1240], [1790, 1900]], platforms: [[320, 260, 160], [850, 205, 190], [1530, 295, 160], [2250, 225, 180]] },
  { name: 'Garden Overpass', sky: '#c7ecb2', ground: '#3f634c', length: 2500, hills: [600, 1250, 1900], pits: [[870, 960], [1610, 1710]], platforms: [[300, 300, 170], [1080, 230, 160], [1430, 310, 150], [2050, 250, 180]] },
  { name: 'Neon Canal', sky: '#263a69', ground: '#252b4f', length: 2580, hills: [480, 1170, 1840], pits: [[660, 760], [1330, 1440], [2020, 2110]], platforms: [[230, 270, 170], [900, 215, 180], [1530, 260, 170], [2230, 205, 190]] },
  { name: 'Clockwork Pier', sky: '#edc9e2', ground: '#57425f', length: 2600, hills: [650, 1300, 1990], pits: [[420, 520], [1020, 1110], [1680, 1780]], platforms: [[260, 250, 140], [760, 310, 170], [1400, 225, 190], [2160, 280, 170]] }
];

export const RACERS = [
  ['Pip', '#ff6b6b', 'cap'], ['Moss', '#56c596', 'leaf'], ['Orbit', '#718cff', 'antenna'], ['Kite', '#ffb54a', 'scarf'],
  ['Miso', '#e886d1', 'ears'], ['Bolt', '#56cfe1', 'visor'], ['Pebble', '#bc91ff', 'hood'], ['Toast', '#f08757', 'tuft'],
  ['Nori', '#62b5a0', 'headband'], ['Comet', '#f2d94e', 'star'], ['Rook', '#8994a8', 'helmet'], ['Puddle', '#7ed4ff', 'fin']
].map(([name, color, style], id) => ({ id, name, color, style }));

export const WIDTH = 960;
export const HEIGHT = 540;
export const FLOOR = 432;
export const GRAVITY = 0.58;

export function makeRacer(id, lane, look = 0, human = true) {
  return { id, lane, look: look % RACERS.length, human, x: 76 + lane * 34, y: FLOOR - 34, vx: 0, vy: 0, facing: 1, grounded: true, burst: 0, stun: 0, finished: false, finishAt: 0, tint: null };
}

export function makeMatch(trackId, count = 2, humanCount = count) {
  return { trackId: trackId % TRACKS.length, racers: Array.from({ length: count }, (_, i) => makeRacer(i, i, i, i < humanCount)), time: 0, startedAt: Date.now(), status: 'playing', winner: null };
}

export function stepMatch(match, inputs = {}) {
  const track = TRACKS[match.trackId];
  match.time += 1 / 30;
  for (const p of match.racers) {
    if (p.finished) continue;
    const input = inputs[p.id] || {};
    if (p.stun > 0) p.stun--;
    if (input.left || input.right) {
      const dir = input.left ? -1 : 1;
      p.facing = dir;
      if (p.grounded && p.stun === 0) {
        p.vx += dir * 3.1;
        p.vy = -8.3;
        p.grounded = false;
      }
    }
    if (input.burst && p.burst <= 0) {
      p.vx += p.facing * 7.2;
      p.burst = 150;
      p.stun = 6;
    }
    if (p.burst > 0) p.burst--;
    p.vy += GRAVITY;
    p.vx *= 0.985;
    p.x += p.vx;
    p.y += p.vy;
    p.x = Math.max(20, Math.min(track.length - 25, p.x));

    let surface = FLOOR;
    const px = p.x;
    for (const [x, y, w] of track.platforms) {
      if (px + 18 > x && px - 18 < x + w && p.y + 34 <= y + 18 && p.y + 34 + p.vy >= y) surface = Math.min(surface, y);
    }
    const pit = track.pits.find(([a, b]) => px > a && px < b);
    if (!pit && p.y + 34 >= surface && p.vy >= 0) { p.y = surface - 34; p.vy = 0; p.grounded = true; }
    else if (p.y > HEIGHT + 80) { p.x = Math.max(30, p.x - 210); p.y = 30; p.vy = 0; p.stun = 30; }
    else p.grounded = false;

    for (const other of match.racers) {
      if (other === p || other.finished) continue;
      if (Math.abs(other.x - p.x) < 28 && Math.abs(other.y - p.y) < 28) { p.vx += Math.sign(p.x - other.x || 1) * 1.25; other.vx -= Math.sign(p.x - other.x || 1) * 1.25; }
    }
    if (p.x >= track.length - 30) { p.finished = true; p.finishAt = match.time; if (match.winner === null) match.winner = p.id; }
  }
  if (match.racers.every(p => p.finished)) match.status = 'finished';
  return match;
}

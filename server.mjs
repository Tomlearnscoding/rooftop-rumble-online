import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { TRACKS, RACERS, makeMatch, stepMatch } from './shared.mjs';

const require = createRequire(import.meta.url);
const FayeWebSocket = require('faye-websocket');

const root = fileURLToPath(new URL('.', import.meta.url));
const publicDir = join(root, 'public');
const rooms = new Map();
const sockets = new Map();
let nextRoom = 100;

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function send(socket, message) { if (socket && typeof socket.send === 'function') socket.send(JSON.stringify(message)); }
function broadcast(room, message) { for (const player of room.players.values()) send(player.socket, message); }
function publicState(room) { return { room: room.code, mode: room.mode, trackId: room.match.trackId, status: room.match.status, winner: room.match.winner, time: room.match.time, racers: room.match.racers }; }
function newRoom(mode = 'online') {
  const code = String(nextRoom++).slice(-4);
  const room = { code, mode, players: new Map(), inputs: {}, match: makeMatch(Math.floor(Math.random() * TRACKS.length), 0, 0), loop: null };
  rooms.set(code, room);
  return room;
}
function ensureMatch(room) {
  const count = Math.max(1, room.players.size);
  const humans = room.players.size;
  room.match = makeMatch(room.match.trackId, count, humans);
  let index = 0;
  for (const player of room.players.values()) { player.racerId = index; room.match.racers[index].id = index; room.match.racers[index].look = player.look; index++; }
  if (!room.loop) room.loop = setInterval(() => {
    if (room.match.status !== 'playing') return;
    for (const bot of room.match.racers.slice(room.players.size)) {
      room.inputs[bot.id] = { left: bot.x % 220 < 80, right: bot.x % 220 >= 80, burst: bot.burst === 0 && bot.x % 360 > 300 };
    }
    stepMatch(room.match, room.inputs);
    broadcast(room, { type: 'state', state: publicState(room) });
  }, 1000 / 30);
}

function removeFromRoom(socket) {
  const player = sockets.get(socket);
  if (!player) return;
  const room = rooms.get(player.room);
  sockets.delete(socket);
  if (!room) return;
  room.players.delete(player.id);
  if (room.players.size === 0) { clearInterval(room.loop); rooms.delete(room.code); return; }
  broadcast(room, { type: 'roster', players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, look: p.look })) });
}

const server = http.createServer(async (req, res) => {
  const path = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const file = join(publicDir, path);
  if (!file.startsWith(publicDir)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
});

function handleSocket(socket) {
  socket.on('message', raw => {
    let message;
    try { message = JSON.parse(String(raw.data ?? raw)); } catch { return; }
    if (message.type === 'hello') {
      const room = message.room ? rooms.get(String(message.room)) : newRoom(message.mode || 'online');
      if (!room || room.players.size >= 4) return send(socket, { type: 'error', message: 'Room unavailable' });
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const player = { id, room: room.code, racerId: room.players.size, name: String(message.name || `Racer ${room.players.size + 1}`).slice(0, 16), look: Number(message.look || room.players.size) % RACERS.length, socket };
      room.players.set(id, player); sockets.set(socket, player); ensureMatch(room);
      send(socket, { type: 'joined', room: room.code, playerId: id, racerId: player.racerId, tracks: TRACKS, racers: RACERS, controls: { left: 'W', right: 'E', action: 'R' } });
      broadcast(room, { type: 'roster', players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, look: p.look })) });
      return;
    }
    const player = sockets.get(socket); if (!player) return;
    const room = rooms.get(player.room); if (!room) return;
    if (message.type === 'input') room.inputs[player.racerId] = message.input || {};
    if (message.type === 'start') { room.match.status = 'playing'; broadcast(room, { type: 'state', state: publicState(room) }); }
    if (message.type === 'selectTrack') { room.match.trackId = Number(message.trackId) % TRACKS.length; }
    if (message.type === 'restart') { ensureMatch(room); broadcast(room, { type: 'state', state: publicState(room) }); }
  });
  socket.on('close', () => removeFromRoom(socket));
}

server.on('upgrade', (request, socket, body) => {
  if (!FayeWebSocket.isWebSocket(request)) return socket.destroy();
  handleSocket(new FayeWebSocket(request, socket, body));
});

const port = Number(process.env.PORT || 8080);
server.listen(port, () => console.log(`Rooftop Rumble Online listening on http://localhost:${port}`));

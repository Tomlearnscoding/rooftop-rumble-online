const $ = id => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
let socket;
let state;
let localPlayer;
let input = { left: false, right: false, burst: false };
let tracks = [];
let racers = [];
let cameraX = 0;

function setStatus(text, error = false) { $('status').textContent = text; $('status').style.color = error ? '#ff8790' : '#8de4c3'; }
function choose(url, type) { socket = new WebSocket(url); socket.addEventListener('open', () => socket.send(JSON.stringify({ type: 'hello', room: $('room').value.trim() || undefined, name: $('name').value.trim() || 'Racer', look: Number($('look').value), mode: 'online' }))); socket.addEventListener('message', event => handle(JSON.parse(event.data))); socket.addEventListener('close', () => setStatus('连接已断开', true)); }
function connect() { const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`; choose(url); }
function handle(message) {
  if (message.type === 'error') return setStatus(message.message, true);
  if (message.type === 'joined') { localPlayer = message.racerId; tracks = message.tracks; racers = message.racers; $('track').replaceChildren(...tracks.map((t, i) => new Option(`${i + 1}. ${t.name}`, i))); $('look').replaceChildren(...racers.map((r, i) => new Option(r.name, i))); $('lobby').hidden = true; $('game').hidden = false; $('roomLabel').textContent = `房间 ${message.room}`; setStatus('已进入房间'); requestAnimationFrame(render); }
  if (message.type === 'roster') $('roster').textContent = `${message.players.length}/4 名玩家`;
  if (message.type === 'state') { state = message.state; if (state.status === 'finished') $('result').textContent = `玩家 ${state.winner + 1} 获胜`; }
}
function sendInput() { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'input', input })); }
function press(key, value) { if (key === 'w' || key === 'i') input.left = value; if (key === 'e' || key === 'o') input.right = value; if (key === 'r' || key === 'p') input.burst = value; sendInput(); }
addEventListener('keydown', event => { const key = event.key.toLowerCase(); if ('weirop'.includes(key)) { event.preventDefault(); press(key, true); } });
addEventListener('keyup', event => { const key = event.key.toLowerCase(); if ('weirop'.includes(key)) { event.preventDefault(); press(key, false); } });
$('create').onclick = () => { $('room').value = ''; connect(); };
$('join').onclick = () => { if (!$('room').value.trim()) return setStatus('请输入房间号', true); connect(); };
$('restart').onclick = () => socket?.send(JSON.stringify({ type: 'restart' }));
$('track').onchange = () => socket?.send(JSON.stringify({ type: 'selectTrack', trackId: Number($('track').value) }));

function roundedRect(x, y, w, h, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function drawCharacter(p, x, y) {
  const r = racers[p.look % racers.length] || { color: '#fff', style: 'cap', name: '?' };
  ctx.save(); ctx.translate(x, y); if (p.facing < 0) ctx.scale(-1, 1);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 36, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#201d3e'; ctx.lineWidth = 3; ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f9f5eb'; ctx.beginPath(); ctx.arc(5, -3, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#201d3e'; ctx.beginPath(); ctx.arc(6, -3, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7b75f'; if (r.style === 'cap') ctx.fillRect(-15, -20, 30, 5); if (r.style === 'leaf') { ctx.beginPath(); ctx.ellipse(-15, -18, 10, 4, -.4, 0, Math.PI * 2); ctx.fill(); } if (r.style === 'antenna') { ctx.beginPath(); ctx.arc(0, -22, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-2, -20, 4, 6); } if (r.style === 'ears') { ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-20, -24); ctx.lineTo(-5, -18); ctx.fill(); ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(20, -24); ctx.lineTo(5, -18); ctx.fill(); } if (r.style === 'scarf') { ctx.fillRect(-19, 10, 38, 5); } if (r.style === 'visor') { ctx.fillStyle = '#c6f7ff'; ctx.fillRect(-13, -6, 26, 6); } if (r.style === 'hood') { ctx.strokeStyle = '#d3b8ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke(); } if (r.style === 'tuft') { ctx.beginPath(); ctx.moveTo(-7, -14); ctx.lineTo(0, -28); ctx.lineTo(7, -14); ctx.fill(); } if (r.style === 'headband') ctx.fillRect(-17, -11, 34, 4); if (r.style === 'star') { ctx.font = '16px sans-serif'; ctx.fillText('✦', -7, -15); } if (r.style === 'helmet') { ctx.fillRect(-17, -14, 34, 6); } if (r.style === 'fin') { ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-25, 8); ctx.lineTo(-12, 13); ctx.fill(); }
  ctx.restore();
}
function render() {
  requestAnimationFrame(render); if (!state) return;
  const track = tracks[state.trackId] || { sky: '#ffe4ad', ground: '#51455d', length: 2400, pits: [], platforms: [] };
  const player = state.racers[localPlayer] || state.racers[0]; cameraX += ((player?.x || 0) - cameraX - 220) * .08; cameraX = Math.max(0, Math.min(track.length - canvas.width, cameraX));
  ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = track.sky; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 12; i++) ctx.fillRect((i * 210 - cameraX * .18) % 1100, 70 + (i % 4) * 28, 80, 7);
  ctx.save(); ctx.translate(-cameraX, 0); ctx.fillStyle = track.ground; ctx.fillRect(0, 432, track.length, 140);
  for (const [a, b] of track.pits || []) { ctx.fillStyle = track.sky; ctx.fillRect(a, 430, b - a, 110); ctx.fillStyle = '#242039'; ctx.fillRect(a, 492, b - a, 48); }
  for (const [x, y, w] of track.platforms || []) roundedRect(x, y, w, 16, 8, '#f7b75f');
  ctx.fillStyle = '#f9f5eb'; ctx.font = '700 16px system-ui'; ctx.fillText(track.name, 24, 34); ctx.fillStyle = '#f7b75f'; ctx.fillRect(track.length - 34, 320, 10, 112);
  for (const p of state.racers) drawCharacter(p, p.x, p.y); ctx.restore();
}
for (let i = 0; i < 12; i++) $('look').appendChild(new Option(`角色 ${i + 1}`, i));
setStatus('输入昵称后创建房间');

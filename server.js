const WebSocket = require('ws');
const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });
const players = new Map();
let nextId = 1;

wss.on('connection', (ws) => {
  const id = nextId++;
  players.set(id, { ws, x: 0, z: 0, angle: 0, species: 'Велоцираптор', hp: 100 });
  ws.send(JSON.stringify({
    type: 'welcome', id: id,
    players: Array.from(players.entries()).filter(([pid]) => pid !== id)
      .map(([pid, p]) => ({ id: pid, x: p.x, z: p.z, angle: p.angle, species: p.species, hp: p.hp }))
  }));
  broadcast({ type: 'join', id: id, species: players.get(id).species }, id);
  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data);
      if (msg.type === 'update') {
        const p = players.get(id);
        if (p) { p.x = msg.x; p.z = msg.z; p.angle = msg.angle; p.species = msg.species || p.species; p.hp = msg.hp || p.hp; }
        broadcast({ type: 'update', id: id, x: p.x, z: p.z, angle: p.angle, species: p.species, hp: p.hp }, id);
      }
    } catch (e) {}
  });
  ws.on('close', () => { players.delete(id); broadcast({ type: 'leave', id: id }, -1); });
});

function broadcast(obj, exceptId) {
  const s = JSON.stringify(obj);
  for (const [pid, p] of players.entries()) {
    if (pid === exceptId) continue;
    if (p.ws.readyState === 1) p.ws.send(s);
  }
}
console.log('Сервер запущен на порту ' + PORT);
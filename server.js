const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// MASTER GOD KEY (Change this before deploying)
// ==========================================
const MASTER_GOD_KEY = process.env.GOD_KEY || "OMEGA_CREATOR_2026";

// ==========================================
// GAME STATE & PHYSICS CONSTANTS
// ==========================================
const worldState = {
  locked: false,
  tick: 0,
  physics: {
    G: 0.45,             // Gravitational constant
    timeScale: 1.0,      // Simulation speed
    etherDensity: 0.5    // Controls Ghost/Spirit spawn & behavior
  },
  celestialBodies: [
    // Central Star (Anchor)
    { id: 'star_0', name: 'Prime Sun', type: 'star', x: 500, y: 350, vx: 0, vy: 0, mass: 12000, radius: 28, color: '#FFD166', builder: 'COSMOS' }
  ],
  entities: [],          // Ghosts, Spirits, Aliens, Machines
  tradesAndMilestones: [], // Player-defined trades, achievements, events
  players: {},           // Active players
  permissions: {},       // Delegated God permissions: { playerId: ['SPAWN_ENTITY', 'EDIT_PHYSICS', 'BUILD_PLANET'] }
  auditLog: []
};

const SKILL_POOL = [
  'Astrodynamics',
  'Atomic Synthesis',
  'Spirit Mediumship',
  'Xenotech Engineering',
  'Mechatronics',
  'Quantum Metallurgy'
];

const ABILITY_POOL = [
  'Gravity Sense',
  'Astral Sight',
  'Matter Transmutation',
  'EMP Pulse',
  'Wormhole Step'
];

// Atomic / Material Recipes (Conservation of Elements)
const ATOMIC_RECIPES = {
  'Alloy Core': { requires: { Iron: 2, Carbon: 1 }, skill: 'Quantum Metallurgy' },
  'Plasma Cell': { requires: { Hydrogen: 3, Helium: 1 }, skill: 'Atomic Synthesis' },
  'Spirit Vessel': { requires: { Quartz: 2, Ectoplasm: 1 }, skill: 'Spirit Mediumship' },
  'Warp Drive': { requires: { 'Alloy Core': 1, 'Plasma Cell': 1 }, skill: 'Xenotech Engineering' },
  'Auto-Drone': { requires: { 'Alloy Core': 1, Silicon: 2 }, skill: 'Mechatronics' }
};

function logAudit(actor, action, detail) {
  const entry = `[Tick ${worldState.tick}] ${actor}: ${action} - ${detail}`;
  worldState.auditLog.unshift(entry);
  if (worldState.auditLog.length > 50) worldState.auditLog.pop();
}

function getRandomSubset(arr, count) {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

function hasPermission(playerId, perm, providedGodKey) {
  if (providedGodKey === MASTER_GOD_KEY) return true;
  const perms = worldState.permissions[playerId] || [];
  return perms.includes(perm) || perms.includes('ALL');
}

// ==========================================
// MULTI-SCALE PHYSICS & LIVING WORLD LOOP
// ==========================================
setInterval(() => {
  worldState.tick++;
  const dt = 0.15 * worldState.physics.timeScale;

  // 1. Macro Orbital Physics (N-Body Gravity)
  const bodies = worldState.celestialBodies;
  for (let i = 0; i < bodies.length; i++) {
    if (bodies[i].type === 'star') continue;
    let ax = 0, ay = 0;
    for (let j = 0; j < bodies.length; j++) {
      if (i === j) continue;
      const dx = bodies[j].x - bodies[i].x;
      const dy = bodies[j].y - bodies[i].y;
      const distSq = dx * dx + dy * dy + 100; // Softening factor
      const dist = Math.sqrt(distSq);
      const force = (worldState.physics.G * bodies[j].mass) / distSq;
      ax += force * (dx / dist);
      ay += force * (dy / dist);
    }
    bodies[i].vx += ax * dt;
    bodies[i].vy += ay * dt;
    bodies[i].x += bodies[i].vx * dt;
    bodies[i].y += bodies[i].vy * dt;
  }

  // 2. Living World Simulation (Active ONLY after World Lock)
  if (worldState.locked) {
    // Spawn autonomous entities periodically
    if (worldState.tick % 80 === 0 && worldState.entities.length < 18) {
      const types = ['Ghost', 'Spirit', 'Alien', 'Machine'];
      const chosenType = types[Math.floor(Math.random() * types.length)];
      worldState.entities.push({
        id: 'ent_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        type: chosenType,
        x: 100 + Math.random() * 800,
        y: 80 + Math.random() * 540,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        energy: 100
      });
    }

    // Update entity movement
    worldState.entities.forEach(ent => {
      ent.x += ent.vx * worldState.physics.timeScale;
      ent.y += ent.vy * worldState.physics.timeScale;
      if (ent.x < 20 || ent.x > 980) ent.vx *= -1;
      if (ent.y < 20 || ent.y > 680) ent.vy *= -1;
    });
  }

  broadcastState();
}, 100);

function broadcastState() {
  const payload = JSON.stringify({
    type: 'STATE_UPDATE',
    state: {
      locked: worldState.locked,
      tick: worldState.tick,
      physics: worldState.physics,
      celestialBodies: worldState.celestialBodies,
      entities: worldState.entities,
      tradesAndMilestones: worldState.tradesAndMilestones,
      players: worldState.players,
      permissions: worldState.permissions,
      auditLog: worldState.auditLog.slice(0, 12)
    }
  });

  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

// ==========================================
// WEBSOCKET MULTIPLAYER & GOD PROTOCOL
// ==========================================
wss.on('connection', (ws) => {
  let currentPlayerId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch (e) {
      return;
    }

    // 1. Player Join & Random Skill Roll
    if (msg.type === 'JOIN') {
      currentPlayerId = 'plr_' + Math.floor(1000 + Math.random() * 9000);
      const isGod = msg.godKey === MASTER_GOD_KEY;

      worldState.players[currentPlayerId] = {
        id: currentPlayerId,
        name: msg.name || 'Traveler',
        gender: msg.gender || 'Non-Binary',
        role: msg.role || 'Explorer',
        isGod,
        x: 500 + (Math.random() - 0.5) * 200,
        y: 350 + (Math.random() - 0.5) * 200,
        skills: getRandomSubset(SKILL_POOL, 2),
        abilities: getRandomSubset(ABILITY_POOL, 2),
        inventory: {
          Hydrogen: 5,
          Helium: 2,
          Carbon: 4,
          Iron: 4,
          Silicon: 3,
          Quartz: 3,
          Ectoplasm: 1
        },
        achievements: []
      };

      if (isGod) {
        logAudit(msg.name, 'GOD_LOGIN', 'Creator entered the universe');
      }

      ws.send(JSON.stringify({
        type: 'WELCOME',
        playerId: currentPlayerId,
        recipes: ATOMIC_RECIPES
      }));
      broadcastState();
    }

    const player = worldState.players[currentPlayerId];
    if (!player) return;

    // 2. Player Movement
    if (msg.type === 'MOVE') {
      player.x = Math.max(20, Math.min(980, player.x + msg.dx));
      player.y = Math.max(20, Math.min(680, player.y + msg.dy));
    }

    // 3. Build Celestial Body (Allowed before Lock, or with God permission)
    if (msg.type === 'BUILD_BODY') {
      const canBuild = !worldState.locked || hasPermission(currentPlayerId, 'BUILD_PLANET', msg.godKey);
      if (!canBuild) return;

      const star = worldState.celestialBodies[0];
      const dx = msg.x - star.x;
      const dy = msg.y - star.y;
      const r = Math.sqrt(dx * dx + dy * dy);
      const orbitalSpeed = Math.sqrt((worldState.physics.G * star.mass) / Math.max(r, 40));
      const vx = (-dy / r) * orbitalSpeed;
      const vy = (dx / r) * orbitalSpeed;

      worldState.celestialBodies.push({
        id: 'body_' + Date.now(),
        name: msg.name || 'Terra-' + worldState.celestialBodies.length,
        type: msg.bodyType || 'planet',
        x: msg.x,
        y: msg.y,
        vx,
        vy,
        mass: Number(msg.mass) || 120,
        radius: Math.min(20, Math.max(6, Math.sqrt(Number(msg.mass) || 120) * 0.8)),
        color: msg.color || '#06D6A0',
        builder: player.name
      });

      logAudit(player.name, 'CELESTIAL_FORGED', `Created ${msg.name}`);
    }

    // 4. Confirm & Lock World
    if (msg.type === 'CONFIRM_LOCK') {
      if (!worldState.locked || hasPermission(currentPlayerId, 'LOCK_CONTROL', msg.godKey)) {
        worldState.locked = msg.lockState !== undefined ? msg.lockState : true;
        logAudit(player.name, 'WORLD_LOCK_STATE', `Locked = ${worldState.locked}`);
      }
    }

    // 5. Atomic & Skill-Based Crafting
    if (msg.type === 'CRAFT') {
      const recipe = ATOMIC_RECIPES[msg.item];
      if (!recipe) return;
      if (!player.skills.includes(recipe.skill) && !player.isGod) return;

      for (const [mat, qty] of Object.entries(recipe.requires)) {
        if ((player.inventory[mat] || 0) < qty) return;
      }
      for (const [mat, qty] of Object.entries(recipe.requires)) {
        player.inventory[mat] -= qty;
      }
      player.inventory[msg.item] = (player.inventory[msg.item] || 0) + 1;
      logAudit(player.name, 'CRAFTED', msg.item);
    }

    // 6. Interact with Living World Entities
    if (msg.type === 'HARVEST_ENTITY') {
      const idx = worldState.entities.findIndex(e => e.id === msg.entityId);
      if (idx === -1) return;
      const ent = worldState.entities[idx];
      const dist = Math.hypot(ent.x - player.x, ent.y - player.y);
      if (dist > 70) return;

      if (ent.type === 'Ghost' || ent.type === 'Spirit') {
        player.inventory.Ectoplasm = (player.inventory.Ectoplasm || 0) + 1;
      } else if (ent.type === 'Alien') {
        player.inventory.Helium = (player.inventory.Helium || 0) + 2;
      } else if (ent.type === 'Machine') {
        player.inventory.Silicon = (player.inventory.Silicon || 0) + 2;
      }
      worldState.entities.splice(idx, 1);
      logAudit(player.name, 'ENTITY_INTERACTION', `Captured/harvested ${ent.type}`);
    }

    // 7. Player-Set Trades, Achievements & Events
    if (msg.type === 'CREATE_CONTRACT') {
      const { category, title, offerItem, offerQty, requestItem, requestQty } = msg;
      if ((player.inventory[offerItem] || 0) < offerQty) return;

      player.inventory[offerItem] -= Number(offerQty);

      worldState.tradesAndMilestones.push({
        id: 'ctr_' + Date.now(),
        creatorId: currentPlayerId,
        creatorName: player.name,
        category,
        title,
        offerItem,
        offerQty: Number(offerQty),
        requestItem,
        requestQty: Number(requestQty),
        completedBy: null
      });
      logAudit(player.name, `POSTED_${category}`, title);
    }

    if (msg.type === 'FULFILL_CONTRACT') {
      const ctr = worldState.tradesAndMilestones.find(c => c.id === msg.contractId);
      if (!ctr || ctr.completedBy) return;
      if ((player.inventory[ctr.requestItem] || 0) < ctr.requestQty) return;

      player.inventory[ctr.requestItem] -= ctr.requestQty;
      player.inventory[ctr.offerItem] = (player.inventory[ctr.offerItem] || 0) + ctr.offerQty;

      const creator = worldState.players[ctr.creatorId];
      if (creator) {
        creator.inventory[ctr.requestItem] = (creator.inventory[ctr.requestItem] || 0) + ctr.requestQty;
      }

      ctr.completedBy = player.name;
      if (ctr.category === 'ACHIEVEMENT') {
        player.achievements.push(ctr.title);
      }
      logAudit(player.name, 'CONTRACT_COMPLETED', ctr.title);
    }

    // 8. GOD MODE & PERMISSION GOVERNANCE
    if (msg.type === 'GOD_ACTION') {
      if (msg.action === 'SET_PHYSICS' && hasPermission(currentPlayerId, 'EDIT_PHYSICS', msg.godKey)) {
        worldState.physics.G = Number(msg.G) || worldState.physics.G;
        worldState.physics.timeScale = Number(msg.timeScale) || worldState.physics.timeScale;
        logAudit(player.name, 'GOD_PHYSICS', `G=${worldState.physics.G}, Speed=${worldState.physics.timeScale}`);
      }

      if (msg.action === 'SPAWN_ENTITY' && hasPermission(currentPlayerId, 'SPAWN_ENTITY', msg.godKey)) {
        worldState.entities.push({
          id: 'god_ent_' + Date.now(),
          type: msg.entityType || 'Alien',
          x: 500,
          y: 200,
          vx: (Math.random() - 0.5) * 3,
          vy: (Math.random() - 0.5) * 3,
          energy: 200
        });
        logAudit(player.name, 'GOD_SPAWN', `Summoned ${msg.entityType}`);
      }

      if (msg.action === 'GRANT_PERMISSION' && msg.godKey === MASTER_GOD_KEY) {
        if (!worldState.permissions[msg.targetPlayerId]) {
          worldState.permissions[msg.targetPlayerId] = [];
        }
        if (!worldState.permissions[msg.targetPlayerId].includes(msg.permission)) {
          worldState.permissions[msg.targetPlayerId].push(msg.permission);
        }
        logAudit(player.name, 'GRANT_PERM', `${msg.permission} -> ${msg.targetPlayerId}`);
      }

      if (msg.action === 'REVOKE_PERMISSION' && msg.godKey === MASTER_GOD_KEY) {
        delete worldState.permissions[msg.targetPlayerId];
        logAudit(player.name, 'REVOKE_PERM', `Cleared permissions for ${msg.targetPlayerId}`);
      }
    }
  });

  ws.on('close', () => {
    if (currentPlayerId) {
      delete worldState.players[currentPlayerId];
      broadcastState();
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Genesis Universe Server running on http://localhost:${PORT}`);
  console.log(`Master God Key: ${MASTER_GOD_KEY}`);
});

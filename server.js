const express = require('express');
const path = require('path');
const http = require('http');
const fs = require('fs');
const crypto = require('crypto');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
// שימוש בנתיב מותאם אישית ל‑Socket.IO במקום ברירת המחדל (/socket.io)
// זה *לא* הצפנה, אבל מקשה על כלים שמחפשים רק את הנתיב הסטנדרטי.
const io = new Server(server, {
  cors: { origin: '*' },
  path: '/game-io'
});

const PORT = process.env.PORT || 8000;

// --- Simple users DB (login + password + persistent progress) ---
const USERS_DB_PATH = path.join(__dirname, 'users.json');
let usersDb = {};

function loadUsersDb() {
  try {
    const raw = fs.readFileSync(USERS_DB_PATH, 'utf8');
    usersDb = JSON.parse(raw);
  } catch (_e) {
    usersDb = {};
  }
}

function saveUsersDb() {
  try {
    fs.writeFileSync(USERS_DB_PATH, JSON.stringify(usersDb, null, 2), 'utf8');
  } catch (_e) {
    // ignore disk errors for now
  }
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

function persistPlayerToUser(p) {
  if (!p || !p.username) return;
  const username = String(p.username);
  const existing = usersDb[username] || { username };
  usersDb[username] = {
    username,
    passHash: existing.passHash || null,
    coins: p.coins || 0,
    inventory: Array.isArray(p.inventory) ? p.inventory : [],
      clothes: p.clothes || { shirt: null, pants: null, shoes: null, wings: null },
      spinWheelSpins: existing.spinWheelSpins || [], // Array of timestamps
    status: p.status || existing.status || '',
    wallPosts: Array.isArray(p.wallPosts) ? p.wallPosts : (existing.wallPosts || []),
    friends: Array.isArray(existing.friends) ? existing.friends : [],
    friendRequests: existing.friendRequests || { sent: [], received: [] }
  };
  saveUsersDb();
}

function getPlayerByUsername(username) {
  if (!username) return null;
  return Object.values(players).find((player) => player && player.username === username) || null;
}

function buildFriendsPayload(username) {
  const user = usersDb[username] || {};
  const friends = Array.isArray(user.friends) ? user.friends : [];
  const friendRequests = user.friendRequests || { sent: [], received: [] };
  const friendsData = friends.map((friendUsername) => {
    const friendPlayer = getPlayerByUsername(friendUsername);
    return {
      username: friendUsername,
      name: friendPlayer ? (friendPlayer.name || friendUsername) : friendUsername,
      isOnline: !!friendPlayer
    };
  });
  return {
    friends,
    friendsData,
    sentRequests: friendRequests.sent || [],
    receivedRequests: friendRequests.received || []
  };
}

function emitFriendsUpdateToUser(username) {
  if (!username) return;
  const player = getPlayerByUsername(username);
  if (!player) return;
  const targetSocket = io.sockets.sockets.get(player.id);
  if (!targetSocket) return;
  targetSocket.emit('friends:update', buildFriendsPayload(username));
}

function notifyFriendsStatusChange(username) {
  const user = usersDb[username];
  if (!user || !Array.isArray(user.friends)) return;
  user.friends.forEach((friendUsername) => emitFriendsUpdateToUser(friendUsername));
}

function isItemEquipped(player, itemId) {
  if (!player || !player.clothes) return false;
  return Object.values(player.clothes).includes(itemId);
}

function unequipItem(player, itemId) {
  if (!player || !player.clothes) return;
  Object.keys(player.clothes).forEach(slot => {
    if (player.clothes[slot] === itemId) {
      player.clothes[slot] = null;
    }
  });
}

function getTradeByPlayerId(socketId) {
  const tradeId = playerTrades.get(socketId);
  if (!tradeId) return null;
  return activeTrades.get(tradeId) || null;
}

function removePendingRequest(targetId, requesterId) {
  if (!pendingTradeRequests.has(targetId)) return;
  const set = pendingTradeRequests.get(targetId);
  if (set.has(requesterId)) {
    set.delete(requesterId);
  }
  if (set.size === 0) {
    pendingTradeRequests.delete(targetId);
  }
}

function cleanupPendingRequestsForRequester(requesterId) {
  pendingTradeRequests.forEach((set, targetId) => {
    if (set.has(requesterId)) {
      set.delete(requesterId);
      if (set.size === 0) {
        pendingTradeRequests.delete(targetId);
      }
    }
  });
}

function sendTradeSnapshot(trade, playerId, eventName = 'trade:update') {
  const socketInstance = io.sockets.sockets.get(playerId);
  if (!socketInstance) return;
  const partnerId = trade.players.find(id => id !== playerId);
  const partner = players[partnerId];
  socketInstance.emit(eventName, {
    tradeId: trade.id,
    partnerId,
    partnerName: partner ? (partner.name || partner.username || 'שחקן') : 'שחקן',
    myItems: trade.items[playerId] || [],
    partnerItems: trade.items[partnerId] || [],
    myConfirmed: !!trade.confirmed[playerId],
    partnerConfirmed: !!trade.confirmed[partnerId]
  });
}

function broadcastTradeUpdate(trade, eventName = 'trade:update') {
  trade.players.forEach((playerId) => sendTradeSnapshot(trade, playerId, eventName));
}

function removeItemFromInventory(player, itemId) {
  if (!player || !Array.isArray(player.inventory)) return;
  const idx = player.inventory.indexOf(itemId);
  if (idx !== -1) {
    player.inventory.splice(idx, 1);
  }
}

function broadcastFullPlayerUpdate(p) {
  if (!p) return;
  const updateData = {
    id: p.id,
    x: p.x,
    y: p.y,
    tileX: p.tileX,
    tileY: p.tileY,
    name: p.name,
    color: p.color,
    clothes: p.clothes || { shirt: null, pants: null, shoes: null },
    score: p.score,
    coins: p.coins,
    inventory: p.inventory || [],
    isInvisible: p.isInvisible || false,
    isStarred: p.isStarred || false,
    isGhost: p.isGhost || false,
    status: p.status || '',
    wallPosts: p.wallPosts || []
  };
  if (p.isGhost || p.isInvisible) {
    const targetSocket = io.sockets.sockets.get(p.id);
    if (targetSocket) targetSocket.emit('player:update', updateData);
  } else {
    io.emit('player:update', updateData);
  }
}

function cancelTrade(tradeId, reason = 'ההחלפה בוטלה.') {
  const trade = activeTrades.get(tradeId);
  if (!trade) return;
  activeTrades.delete(tradeId);
  trade.players.forEach((playerId) => {
    playerTrades.delete(playerId);
    const targetSocket = io.sockets.sockets.get(playerId);
    if (targetSocket) {
      targetSocket.emit('trade:cancel', { tradeId, reason });
    }
  });
}

function finalizeTrade(trade) {
  const [playerAId, playerBId] = trade.players;
  const playerA = players[playerAId];
  const playerB = players[playerBId];
  if (!playerA || !playerB) {
    cancelTrade(trade.id, 'ההחלפה בוטלה כי אחד השחקנים אינו מחובר.');
    return;
  }
  playerA.inventory = Array.isArray(playerA.inventory) ? playerA.inventory : [];
  playerB.inventory = Array.isArray(playerB.inventory) ? playerB.inventory : [];
  const itemsA = trade.items[playerAId] || [];
  const itemsB = trade.items[playerBId] || [];
  const hasAllA = itemsA.every(item => playerA.inventory.includes(item));
  const hasAllB = itemsB.every(item => playerB.inventory.includes(item));
  if (!hasAllA || !hasAllB) {
    cancelTrade(trade.id, 'ההחלפה בוטלה כי פריט חסר.');
    return;
  }
  itemsA.forEach(item => {
    unequipItem(playerA, item);
    removeItemFromInventory(playerA, item);
  });
  itemsB.forEach(item => {
    unequipItem(playerB, item);
    removeItemFromInventory(playerB, item);
  });
  itemsA.forEach(item => { if (!playerB.inventory.includes(item)) playerB.inventory.push(item); });
  itemsB.forEach(item => { if (!playerA.inventory.includes(item)) playerA.inventory.push(item); });
  activeTrades.delete(trade.id);
  playerTrades.delete(playerAId);
  playerTrades.delete(playerBId);
  persistPlayerToUser(playerA);
  persistPlayerToUser(playerB);
  broadcastFullPlayerUpdate(playerA);
  broadcastFullPlayerUpdate(playerB);
  const socketA = io.sockets.sockets.get(playerAId);
  const socketB = io.sockets.sockets.get(playerBId);
  if (socketA) {
    socketA.emit('trade:complete', {
      tradeId: trade.id,
      partnerName: playerB.name || playerB.username || 'שחקן',
      received: itemsB,
      given: itemsA
    });
  }
  if (socketB) {
    socketB.emit('trade:complete', {
      tradeId: trade.id,
      partnerName: playerA.name || playerA.username || 'שחקן',
      received: itemsA,
      given: itemsB
    });
  }
}

// Check if user can spin the wheel (3 spins, then 24 hour cooldown)
function canUserSpin(username) {
  if (!username) return { canSpin: false, remaining: 0, used: 0, cooldownUntil: null };
  
  // Admins have unlimited spins
  if (ADMIN_USERNAMES.has(username)) {
    return { canSpin: true, remaining: Infinity, used: 0, cooldownUntil: null };
  }
  
  const user = usersDb[username];
  if (!user) return { canSpin: true, remaining: 3, used: 0, cooldownUntil: null }; // New user
  
  const spins = Array.isArray(user.spinWheelSpins) ? user.spinWheelSpins : [];
  
  if (spins.length === 0) {
    return { canSpin: true, remaining: 3, used: 0, cooldownUntil: null };
  }
  
  // Get the last 3 spins (most recent)
  const lastSpins = spins.slice(-3).map(ts => new Date(ts)).sort((a, b) => b - a);
  const lastSpinTime = lastSpins[0];
  
  // If user has used less than 3 spins, they can still spin
  if (lastSpins.length < 3) {
    return {
      canSpin: true,
      remaining: 3 - lastSpins.length,
      used: lastSpins.length,
      cooldownUntil: null
    };
  }
  
  // User has used 3 spins - check if 24 hours have passed since the first of the last 3 spins
  const firstOfLastThree = lastSpins[lastSpins.length - 1]; // Oldest of the last 3
  const now = new Date();
  const timeSinceFirstSpin = now - firstOfLastThree;
  const twentyFourHours = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
  
  if (timeSinceFirstSpin >= twentyFourHours) {
    // 24 hours have passed - reset to 3 spins
    return { canSpin: true, remaining: 3, used: 0, cooldownUntil: null };
  }
  
  // Still in cooldown - calculate based on SERVER time
  const cooldownUntil = new Date(firstOfLastThree.getTime() + twentyFourHours);
  const serverTime = Date.now(); // Server time in milliseconds
  const timeRemaining = Math.max(0, cooldownUntil.getTime() - serverTime);
  
  return {
    canSpin: false,
    remaining: 0,
    used: 3,
    cooldownUntil: cooldownUntil.toISOString(),
    timeRemaining: timeRemaining, // Time remaining in milliseconds
    serverTime: serverTime // Server's current time
  };
}

// Record a spin for the user
function recordSpin(username) {
  if (!username) return;
  
  const user = usersDb[username];
  if (!user) {
    usersDb[username] = { username, spinWheelSpins: [] };
  }
  
  if (!Array.isArray(usersDb[username].spinWheelSpins)) {
    usersDb[username].spinWheelSpins = [];
  }
  
  // Add current timestamp
  usersDb[username].spinWheelSpins.push(new Date().toISOString());
  
  // Keep only last 30 days of spins to avoid database bloat
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  usersDb[username].spinWheelSpins = usersDb[username].spinWheelSpins.filter(timestamp => {
    return new Date(timestamp) >= thirtyDaysAgo;
  });
  
  saveUsersDb();
}

loadUsersDb();

app.use(express.static(__dirname));
// Explicit root route to ensure '/' serves index.html on some hosts
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// World configuration: player movement speed (higher = faster)
const WORLD = { width: 2000, height: 2000, speed: 12 };
const players = {}; // socketId -> { id, x, y, name, color, clothes, score, coins, isInvisible, isStarred }
let collectibles = {}; // id -> { id, x, y, type, value }
let collectibleIdCounter = 0;
const activeTrades = new Map();
const playerTrades = new Map();
const pendingTradeRequests = new Map();

// Anti-speedhack: Track request rates per socket
const socketRequestTimes = {}; // socketId -> { eventType -> [timestamps] }
const MAX_REQUESTS_PER_SECOND = 20; // Maximum requests per second per socket
const SPEEDHACK_DETECTION_WINDOW = 1000; // 1 second window
const SPEEDHACK_AUTO_BAN = true; // Auto-disconnect speedhackers

// Check for speedhack and disconnect if detected
function checkSpeedhack(socketId, eventType = 'any') {
  if (!socketRequestTimes[socketId]) {
    socketRequestTimes[socketId] = {};
  }
  
  if (!socketRequestTimes[socketId][eventType]) {
    socketRequestTimes[socketId][eventType] = [];
  }
  
  const now = Date.now();
  const requests = socketRequestTimes[socketId][eventType];
  
  // Remove requests older than 1 second
  socketRequestTimes[socketId][eventType] = requests.filter(timestamp => now - timestamp < SPEEDHACK_DETECTION_WINDOW);
  
  // Add current request
  requests.push(now);
  
  // Count total requests in last second across all event types
  let totalRequests = 0;
  for (const type in socketRequestTimes[socketId]) {
    const typeRequests = socketRequestTimes[socketId][type].filter(timestamp => now - timestamp < SPEEDHACK_DETECTION_WINDOW);
    totalRequests += typeRequests.length;
  }
  
  // If too many requests, disconnect (speedhack detected)
  if (totalRequests > MAX_REQUESTS_PER_SECOND) {
    console.log(`[SPEEDHACK DETECTED] Socket ${socketId} sent ${totalRequests} requests in 1 second. Disconnecting...`);
    
    // Disconnect the socket
    const socket = io.sockets.sockets.get(socketId);
    if (socket) {
      socket.emit('speedhack:detected', { message: 'נחשפת שימוש ב-speedhack. החיבור נותק.' });
      socket.disconnect(true);
    }
    
    // Clean up
    delete socketRequestTimes[socketId];
    if (players[socketId]) {
      delete players[socketId];
    }
    
    return true; // Speedhack detected
  }
  
  return false; // No speedhack
}

// רשימת המשתמשים שהם מנהלים אמיתיים במשחק
const ADMIN_USERNAMES = new Set(['lior', 'liorman']);
// הגבלה על כמות מטבעות שמנהל יכול להוסיף בפעולה אחת – כדי למנוע באגים / ניצול
const MAX_ADMIN_COINS_PER_OP = 5000;

// Simple allowed catalog for clothes keys per slot
const CATALOG = {
  shirt: ['shirt_blue','shirt_green','shirt_red','shirt_hoodie'],
  pants: ['pants_blue','pants_black','pants_jeans'],
  shoes: ['shoes_white','shoes_red','shoes_boots']
};

const SHOP_ITEMS = {
  'SwordOfFire':   { cost: 500,  name: 'חרב אש',               slot: 'hand' },
  'GoldShield':    { cost: 300,  name: 'מגן זהב',              slot: 'offhand' },
  'DiamondHelmet': { cost: 1000, name: 'קסדת יהלום',          slot: 'hat' },
  'MagicCape':     { cost: 400,  name: 'גלימת קסם',            slot: 'cape' },
  // פריטים נדירים חדשים לחנות
  'RoyalHat':      { cost: 1500, name: 'כובע מלכותי נדיר',     slot: 'hat' },
  'GalaxyShirt':   { cost: 1400, name: 'חולצת גלקסיה נדירה',   slot: 'shirt' },
  'ForestShirt':   { cost: 1100, name: 'חולצת יער קסומה',      slot: 'shirt' },
  'ShadowPants':   { cost: 1200, name: 'מכנסי צללים נדירים',   slot: 'pants' },
  'SkyPants':      { cost: 900,  name: 'מכנסי שמיים',          slot: 'pants' },
  // שיער נדיר לחנות
  'HairShortBrown': { cost: 800,  name: 'שיער קצר חום',        slot: 'hair' },
  'HairLongBrown':  { cost: 950,  name: 'שיער ארוך חלק',       slot: 'hair' },
  'HairSpikyBlue':  { cost: 1200, name: 'שיער קוצים כחול',     slot: 'hair' },
  // מסיכת ספיידרמן
  'SpiderManMask':  { cost: 1000, name: 'מסיכת ספיידרמן',      slot: 'hat' },
  // פריטים נדירים חדשים
  'BirthdayCrown':  { cost: 2000, name: 'כתר יום הולדת מהבהב', slot: 'hat' },
  'NinjaMask':      { cost: 1800, name: 'מסכת נינג\'ה מגניבה', slot: 'hat' }
};

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

// Collectible types
// coin - מטבעות זהב בלבד (לפחות 50 מטבעות כל אחד, בלי ניקוד)
const COLLECTIBLE_TYPES = {
  coin: { value: 50, icon: '🪙', color: '#FFD700', radius: 8, givesCoins: true, givesScore: false }
};

// Spawn collectibles on tiles
const ROOM_WIDTH = 20;
const ROOM_HEIGHT = 15;

// Spawn point - center of the room (where all players spawn)
const SPAWN_TILE_X = Math.floor(ROOM_WIDTH / 2);
const SPAWN_TILE_Y = Math.floor(ROOM_HEIGHT / 2);

// Tiles with furniture (cannot spawn collectibles here)
const FURNITURE_TILES = [
  { tileX: 3, tileY: 3 },  // sofa
  { tileX: 5, tileY: 3 },  // table
  { tileX: 7, tileY: 5 },  // plant
  { tileX: 12, tileY: 4 }, // sofa
  { tileX: 15, tileY: 6 }  // table
];

function isTileOccupied(tileX, tileY) {
  // Check if tile has furniture
  for (const furniture of FURNITURE_TILES) {
    if (furniture.tileX === tileX && furniture.tileY === tileY) {
      return true;
    }
  }
  // Check if tile is spawn point
  if (tileX === SPAWN_TILE_X && tileY === SPAWN_TILE_Y) {
    return true;
  }
  // Check if tile already has a collectible
  for (const id in collectibles) {
    const c = collectibles[id];
    if (c.tileX === tileX && c.tileY === tileY) {
      return true;
    }
  }
  return false;
}

function spawnCollectible() {
  const types = Object.keys(COLLECTIBLE_TYPES);
  const type = types[Math.floor(Math.random() * types.length)];
  
  // Try to find an empty tile (max 50 attempts to avoid infinite loop)
  let attempts = 0;
  let tileX, tileY;
  do {
    tileX = Math.floor(Math.random() * ROOM_WIDTH);
    tileY = Math.floor(Math.random() * ROOM_HEIGHT);
    attempts++;
  } while (isTileOccupied(tileX, tileY) && attempts < 50);
  
  // Only spawn if we found an empty tile
  if (!isTileOccupied(tileX, tileY)) {
    const id = `collectible_${collectibleIdCounter++}`;
    collectibles[id] = {
      id,
      tileX,
      tileY,
      type,
      value: COLLECTIBLE_TYPES[type].value
    };
    io.emit('collectible:spawn', collectibles[id]);
  }
}

// Initialize collectibles (spawn 30 at start)
// DISABLED - מטבעות מבוטלים
// Clear any old collectibles first
collectibles = {};
collectibleIdCounter = 0;
// for (let i = 0; i < 30; i++) {
//   spawnCollectible();
// }

// Spawn new collectibles periodically
// DISABLED - מטבעות מבוטלים
// setInterval(() => {
//   const count = Object.keys(collectibles).length;
//   if (count < 30) {
//     spawnCollectible();
//   }
// }, 3000); // Spawn every 3 seconds if below threshold

// Check for collection (tile-based) - called when player moves to a tile
function checkCollection(playerId) {
  const p = players[playerId];
  if (!p) return;
  
  // Get player's current tile position
  const pTileX = typeof p.tileX === 'number' ? p.tileX : 0;
  const pTileY = typeof p.tileY === 'number' ? p.tileY : 0;
  
  // Check all collectibles
  for (const id in collectibles) {
    const c = collectibles[id];
    
    // Must have valid tile coordinates
    if (typeof c.tileX !== 'number' || typeof c.tileY !== 'number') {
      continue; // Skip collectibles without tile coordinates
    }
    
    const cTileX = c.tileX;
    const cTileY = c.tileY;
    
    // Check if player is on the same tile as collectible
    if (cTileX === pTileX && cTileY === pTileY) {
      // Collected!
      // וודא שהמטבעות תמיד מספרים לפני הוספה
      if (p.coins === undefined || p.coins === null) p.coins = 0;

      // רק מטבעות זהב שמוסיפים Coins, בלי ניקוד בכלל
      const typeInfo = COLLECTIBLE_TYPES[c.type];
      if (typeInfo && typeInfo.givesCoins) {
        p.coins = p.coins + c.value;
      }
      
      delete collectibles[id];
      // שלח עדכון מלא של השחקן כדי שהמטבעות יתעדכנו נכון
      const updateData = {
        id: p.id,
        x: p.x,
        y: p.y,
        tileX: p.tileX || 0,
        tileY: p.tileY || 0,
        name: p.name,
        color: p.color,
        clothes: p.clothes || { shirt: null, pants: null, shoes: null },
        // משאירים score קיים אבל לא משתמשים בו יותר
        score: p.score,
        coins: p.coins,
        isInvisible: p.isInvisible || false,
        isStarred: p.isStarred || false
      };
      // שלח עדכון מלא של השחקן
      if (p.isInvisible) {
        const targetSocket = io.sockets.sockets.get(playerId);
        if (targetSocket) targetSocket.emit('player:update', updateData);
      } else {
        io.emit('player:update', updateData);
      }
      // שמור את מצב השחקן בחשבון (אם מחובר למשתמש)
      persistPlayerToUser(p);
      // שלח את סוג האוסף שנאסף כדי שהלקוח יידע מה להציג
      io.emit('collectible:collected', { 
        collectibleId: id, 
        playerId, 
        score: p.score, 
        coins: p.coins,
        collectibleType: c.type, // סוג האוסף שנאסף
        value: c.value // הערך של האוסף
      });
      io.emit('leaderboard:update', getLeaderboard());
      // Spawn new one - DISABLED (מטבעות מבוטלים)
      // setTimeout(() => spawnCollectible(), 500);
      break;
    }
  }
}

// Get leaderboard
function getLeaderboard() {
  return Object.values(players)
    // דירוג לפי כמות מטבעות (לא ניקוד)
    .sort((a, b) => (b.coins || 0) - (a.coins || 0))
    .slice(0, 10)
    .map(p => ({ id: p.id, name: p.name, coins: p.coins || 0 }));
}

// בדיקה אם אותו שם משתמש כבר מחובר משקע (socket) אחר
function isUsernameLoggedInElsewhere(username, currentSocketId) {
  const uname = String(username || '');
  if (!uname) return false;
  for (const [sid, p] of Object.entries(players)) {
    if (sid === currentSocketId) continue;
    if (p && p.username && String(p.username) === uname) {
      return true;
    }
  }
  return false;
}

// החזר תמונת מצב של כל המשתמשים הרשומים + סטטוס אונליין/אופליין
function getUsersSnapshot() {
  const onlineByUsername = new Set();
  Object.values(players).forEach(p => {
    if (p.username) {
      onlineByUsername.add(String(p.username));
    }
  });

  return Object.values(usersDb).map(u => ({
    username: u.username,
    coins: u.coins || 0,
    hasInventory: Array.isArray(u.inventory) && u.inventory.length > 0,
    online: onlineByUsername.has(String(u.username))
  })).sort((a, b) => a.username.localeCompare(b.username, 'he-IL'));
}

function isSocketAdmin(socket) {
  const p = players[socket.id];
  return !!(p && p.isAdmin && ADMIN_USERNAMES.has(p.username || ''));
}

io.on('connection', (socket) => {
  const TILE_SIZE = 64;
  const spawnX = (SPAWN_TILE_X - SPAWN_TILE_Y) * (TILE_SIZE / 2);
  const spawnY = (SPAWN_TILE_X + SPAWN_TILE_Y) * (TILE_SIZE / 4);
  const spawn = {
    id: socket.id,
    tileX: SPAWN_TILE_X,
    tileY: SPAWN_TILE_Y,
    x: spawnX,
    y: spawnY,
    color: `hsl(${Math.floor(Math.random() * 360)}, 80%, 60%)`,
    name: 'שחקן',
    clothes: { shirt: null, pants: null, shoes: null },
    score: 0,
    coins: 0,
    inventory: [],
    isInvisible: false,
    isStarred: false,
    isAdmin: false,
    username: null,
    isMuted: false,
    mutedUntil: null, // Timestamp when mute expires
    isGhost: false, // Ghost mode - completely invisible to everyone (admin only)
    status: '', // Profile status
    wallPosts: [] // Wall posts array
  };
  players[socket.id] = spawn;

  // שלח init עם כל השחקנים (כולל בלתי נראים) - הלקוח יסתיר אותם בעצמו
  // אבל לא שולח שחקנים ב-ghost mode לאף אחד (אפילו לא למנהלים אחרים)
  const visiblePlayers = {};
  Object.keys(players).forEach(id => {
    const player = players[id];
    // Only include player if they're not in ghost mode (no exceptions)
    if (!player.isGhost) {
      visiblePlayers[id] = player;
    }
    // For the admin themselves, include them even if ghost (so they see themselves)
    if (id === socket.id) {
      visiblePlayers[id] = player;
    }
  });
  
  socket.emit('init', { 
    id: socket.id, 
    players: visiblePlayers, 
    catalog: CATALOG,
    shopItems: SHOP_ITEMS,
    collectibles,
    collectibleTypes: COLLECTIBLE_TYPES,
    leaderboard: getLeaderboard(),
    isAdmin: !!spawn.isAdmin
  });
  // שלח player:join רק אם השחקן לא בלתי נראה ולא ב-ghost mode
  // Ghost mode = לא נראה לאף אחד כולל מנהלים אחרים
  if (!spawn.isInvisible && !spawn.isGhost) {
    socket.broadcast.emit('player:join', spawn);
  }

  // --- Auth: register new account ---
  socket.on('auth:register', (payload = {}, cb = () => {}) => {
    const username = String((payload.username || '')).trim();
    const password = String(payload.password || '');
    const passHashFromClient = typeof payload.passHash === 'string' ? payload.passHash : null;
    if (!username || (!password && !passHashFromClient)) {
      return cb({ ok: false, error: 'יש למלא שם משתמש וסיסמה' });
    }
    if (username.length > 20) {
      return cb({ ok: false, error: 'שם המשתמש ארוך מדי (מקסימום 20 תווים)' });
    }
    if (usersDb[username] && usersDb[username].passHash) {
      return cb({ ok: false, error: 'שם המשתמש כבר קיים' });
    }

    // תמיכה גם בלקוחות ישנים ששולחים סיסמה רגילה, וגם בחדשים ששולחים האש מוכן
    const passHash = passHashFromClient || hashPassword(password);
    // משתמש חדש מתחיל עם 100 מטבעות ובלי פריטים
    usersDb[username] = {
      username,
      passHash,
      coins: 100,
      inventory: [],
      clothes: { shirt: null, pants: null, shoes: null }
    };
    saveUsersDb();

    const p = players[socket.id];
    if (p) {
      p.username = username;
      p.name = username;
      p.coins = usersDb[username].coins;
      p.inventory = usersDb[username].inventory;
      p.clothes = usersDb[username].clothes;
      p.isAdmin = ADMIN_USERNAMES.has(username);
      // העבר את השחקן לנקודת ה-spawn באמצע המפה
      p.tileX = SPAWN_TILE_X;
      p.tileY = SPAWN_TILE_Y;

      const updateData = {
        id: p.id,
        tileX: p.tileX,
        tileY: p.tileY,
        name: p.name,
        color: p.color,
        clothes: p.clothes || { shirt: null, pants: null, shoes: null },
        score: p.score,
        coins: p.coins,
        inventory: p.inventory || [],
        isInvisible: p.isInvisible || false,
        isStarred: p.isStarred || false,
        isGhost: p.isGhost || false
      };
      // Ghost mode = not visible to anyone (only self sees update)
      if (p.isGhost) {
        socket.emit('player:update', updateData);
      } else if (p.isInvisible) {
        socket.emit('player:update', updateData);
      } else {
        io.emit('player:update', updateData);
      }
    }

    cb({ ok: true, username, coins: usersDb[username].coins || 0, isAdmin: !!players[socket.id].isAdmin });
  });

  // --- Auth: login to existing account ---
  socket.on('auth:login', (payload = {}, cb = () => {}) => {
    const username = String((payload.username || '')).trim();
    const password = String(payload.password || '');
    const passHashFromClient = typeof payload.passHash === 'string' ? payload.passHash : null;
    if (!username || (!password && !passHashFromClient)) {
      return cb({ ok: false, error: 'יש למלא שם משתמש וסיסמה' });
    }
    const user = usersDb[username];
    if (!user || !user.passHash) {
      return cb({ ok: false, error: 'משתמש לא קיים או סיסמה שגויה' });
    }
    // שוב – אם הלקוח שלח האש מוכן, נשתמש בו. אחרת נחשב האש מהסיסמה.
    const passHash = passHashFromClient || hashPassword(password);
    if (user.passHash !== passHash) {
      return cb({ ok: false, error: 'משתמש לא קיים או סיסמה שגויה' });
    }

    // מניעת התחברות כפולה מאותו משתמש משני מכשירים שונים בו־זמנית
    if (isUsernameLoggedInElsewhere(username, socket.id)) {
      return cb({ ok: false, error: 'משתמש זה כבר מחובר ממכשיר אחר. אנא התנתק שם קודם.' });
    }

    const p = players[socket.id];
    if (p) {
      p.username = username;
      p.name = username;
      p.coins = user.coins || 0;
      p.inventory = Array.isArray(user.inventory) ? user.inventory : [];
      p.clothes = user.clothes || { shirt: null, pants: null, shoes: null };
      p.isAdmin = ADMIN_USERNAMES.has(username);
      p.status = user.status || '';
      p.wallPosts = Array.isArray(user.wallPosts) ? user.wallPosts : [];
      
      // שלח נתוני חברים עם שמות
      const friendRequests = user.friendRequests || { sent: [], received: [] };
      const friendsList = Array.isArray(user.friends) ? user.friends : [];
      // המר socket.id ל-usernames עבור חברים ישנים (migration)
      const friendsWithNames = friendsList.map(friendId => {
        // אם זה socket.id, נסה למצוא את ה-username
        const friendPlayer = Object.values(players).find(p => p.id === friendId);
        if (friendPlayer) {
          return friendPlayer.username;
        }
        // אם זה כבר username, החזר אותו
        if (usersDb[friendId]) {
          return friendId;
        }
        // אם לא מצאנו, נשאיר את ה-ID הישן (יתעדכן בהמשך)
        return friendId;
      });
      
      // עדכן את הרשימה ב-DB אם יש שינויים
      if (JSON.stringify(friendsWithNames) !== JSON.stringify(friendsList)) {
        usersDb[username] = {
          ...user,
          friends: friendsWithNames
        };
        saveUsersDb();
      }
      
      // שלח עם שמות החברים
      socket.emit('friends:update', buildFriendsPayload(username));
      notifyFriendsStatusChange(username);
      // העבר את השחקן לנקודת ה-spawn באמצע המפה
      p.tileX = SPAWN_TILE_X;
      p.tileY = SPAWN_TILE_Y;

      const updateData = {
        id: p.id,
        tileX: p.tileX,
        tileY: p.tileY,
        name: p.name,
        color: p.color,
        clothes: p.clothes || { shirt: null, pants: null, shoes: null },
        score: p.score,
        coins: p.coins,
        inventory: p.inventory || [],
        isInvisible: p.isInvisible || false,
        isStarred: p.isStarred || false,
        isGhost: p.isGhost || false,
        status: p.status || '',
        wallPosts: p.wallPosts || []
      };
      // Ghost mode = not visible to anyone (only self sees update)
      if (p.isGhost) {
        socket.emit('player:update', updateData);
      } else if (p.isInvisible) {
        socket.emit('player:update', updateData);
      } else {
        io.emit('player:update', updateData);
      }
    }

    cb({ ok: true, username, coins: (user.coins || 0), isAdmin: !!players[socket.id].isAdmin });
  });

  socket.on('player:updateName', (name) => {
    // Check for speedhack - disconnect if detected
    if (checkSpeedhack(socket.id, 'player:updateName')) {
      return; // Already disconnected
    }
    
    if (typeof name === 'string' && players[socket.id]) {
      const p = players[socket.id];
      // אם לשחקן יש username (התחבר לחשבון) – אל תאפשר שינוי שם ידני
      if (p.username) {
        return;
      }
      p.name = name.substring(0, 20);
      // וודא שהמטבעות והניקוד תמיד נשמרים
      if (p.coins === undefined || p.coins === null) p.coins = 0;
      if (p.score === undefined || p.score === null) p.score = 0;
      // שלח עדכון עם כל השדות (כולל coins, score)
      const updateData = {
        id: p.id,
        tileX: p.tileX || 0,
        tileY: p.tileY || 0,
        name: p.name,
        color: p.color,
        clothes: p.clothes || { shirt: null, pants: null, shoes: null },
        score: p.score,
        coins: p.coins,
        isInvisible: p.isInvisible || false,
        isStarred: p.isStarred || false,
        isGhost: p.isGhost || false
      };
      // Ghost mode = not visible to anyone (only self sees update)
      if (p.isGhost) {
        socket.emit('player:update', updateData);
      } else if (p.isInvisible) {
        socket.emit('player:update', updateData);
      } else {
        io.emit('player:update', updateData);
      }
    }
  });


  // Move to tile (isometric tile-based movement)
  socket.on('player:moveToTile', (target) => {
    // Check for speedhack - disconnect if detected
    if (checkSpeedhack(socket.id, 'player:moveToTile')) {
      return; // Already disconnected
    }
    
    const p = players[socket.id];
    if (!p) return;
    if (!target || typeof target.tileX !== 'number' || typeof target.tileY !== 'number') return;
    
    // Clamp to room bounds
    const ROOM_WIDTH = 20;
    const ROOM_HEIGHT = 15;
    const TILE_SIZE = 64;
    const tileX = clamp(Math.floor(target.tileX), 0, ROOM_WIDTH - 1);
    const tileY = clamp(Math.floor(target.tileY), 0, ROOM_HEIGHT - 1);
    
    // Convert tile to world coordinates for smooth rendering
    const isoX = (tileX - tileY) * (TILE_SIZE / 2);
    const isoY = (tileX + tileY) * (TILE_SIZE / 4);
    
    p.tileX = tileX;
    p.tileY = tileY;
    p.x = isoX;
    p.y = isoY;
    
    if (p.coins === undefined || p.coins === null) p.coins = 0;
    if (p.score === undefined || p.score === null) p.score = 0;
    
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      tileX: p.tileX,
      tileY: p.tileY,
      name: p.name,
      color: p.color,
      clothes: p.clothes || { shirt: null, pants: null, shoes: null },
      score: p.score,
      coins: p.coins,
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false,
      isGhost: p.isGhost || false
    };
    
    // Ghost mode = not visible to anyone (only self sees update)
    if (p.isGhost) {
      socket.emit('player:update', updateData);
    } else if (p.isInvisible) {
      socket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
    
    // Check for collection after moving to tile (p.tileX and p.tileY are already updated)
    checkCollection(socket.id);
  });

  // Collect collectible (for smooth movement system)
  socket.on('player:collectCollectible', (payload) => {
    // Check for speedhack - disconnect if detected
    if (checkSpeedhack(socket.id, 'player:collectCollectible')) {
      return; // Already disconnected
    }
    
    const p = players[socket.id];
    if (!p) return;
    
    const { collectibleId, tileX, tileY } = payload || {};
    if (!collectibleId || typeof tileX !== 'number' || typeof tileY !== 'number') return;
    
    // בדוק אם המטבע קיים
    const c = collectibles[collectibleId];
    if (!c) return; // מטבע כבר נאסף או לא קיים
    
    // בדוק אם המטבע נמצא ב-tile הנכון
    if (c.tileX !== tileX || c.tileY !== tileY) {
      // המטבע לא נמצא ב-tile הזה - אולי השחקן רחוק מדי
      return;
    }
    
    // בדוק אם השחקן קרוב מספיק למטבע
    // אפשר לבדוק לפי tile position או לפי world coordinates
    const pTileX = typeof p.tileX === 'number' ? p.tileX : 0;
    const pTileY = typeof p.tileY === 'number' ? p.tileY : 0;
    
    // המרחק ב-tiles (אפשר לאסוף גם אם לא בדיוק על אותו tile, אבל קרוב)
    const tileDistance = Math.abs(pTileX - tileX) + Math.abs(pTileY - tileY);
    
    // אם השחקן קרוב מספיק (בתוך 1 tile) - אסוף את המטבע
    // גם אם השחקן לא בדיוק על אותו tile, אבל קרוב מספיק
    if (tileDistance <= 1) {
      // אסוף את המטבע (השתמש באותה לוגיקה כמו checkCollection)
      if (p.coins === undefined || p.coins === null) p.coins = 0;

      const typeInfo = COLLECTIBLE_TYPES[c.type];
      if (typeInfo && typeInfo.givesCoins) {
        p.coins = p.coins + c.value;
      }
      
      delete collectibles[collectibleId];
      
      // עדכן את tile position של השחקן (אם לא עודכן)
      if (p.tileX !== tileX || p.tileY !== tileY) {
        p.tileX = tileX;
        p.tileY = tileY;
        // עדכן גם world coordinates
        const TILE_SIZE = 64;
        p.x = (tileX - tileY) * (TILE_SIZE / 2);
        p.y = (tileX + tileY) * (TILE_SIZE / 4);
      }
      
      // שלח עדכון מלא של השחקן
      const updateData = {
        id: p.id,
        x: p.x,
        y: p.y,
        tileX: p.tileX || 0,
        tileY: p.tileY || 0,
        name: p.name,
        color: p.color,
        clothes: p.clothes || { shirt: null, pants: null, shoes: null },
        score: p.score,
        coins: p.coins,
        isInvisible: p.isInvisible || false,
        isStarred: p.isStarred || false,
        isGhost: p.isGhost || false
      };
      
      if (p.isInvisible) {
        const targetSocket = io.sockets.sockets.get(socket.id);
        if (targetSocket) targetSocket.emit('player:update', updateData);
      } else {
        io.emit('player:update', updateData);
      }
      
      persistPlayerToUser(p);
      
      // שלח את סוג האוסף שנאסף
      io.emit('collectible:collected', { 
        collectibleId, 
        playerId: socket.id, 
        score: p.score, 
        coins: p.coins,
        collectibleType: c.type,
        value: c.value
      });
      
      io.emit('leaderboard:update', getLeaderboard());
      
      // Spawn new one - DISABLED (מטבעות מבוטלים)
      // setTimeout(() => spawnCollectible(), 500);
    }
  });

  // Teleport player directly למיקום שבחר במיני-מפה (using tiles)
  socket.on('player:teleport', (target) => {
    const p = players[socket.id];
    if (!p) return;
    // Support both tile-based and old x/y for compatibility
    if (target.tileX !== undefined && target.tileY !== undefined) {
      const tileX = clamp(Math.floor(target.tileX), 0, ROOM_WIDTH - 1);
      const tileY = clamp(Math.floor(target.tileY), 0, ROOM_HEIGHT - 1);
      p.tileX = tileX;
      p.tileY = tileY;
    } else if (target.x !== undefined && target.y !== undefined) {
      // Convert old x/y to tiles (rough approximation)
      const tileX = clamp(Math.floor(target.x / 64), 0, ROOM_WIDTH - 1);
      const tileY = clamp(Math.floor(target.y / 64), 0, ROOM_HEIGHT - 1);
      p.tileX = tileX;
      p.tileY = tileY;
    } else {
      return;
    }
    
    if (p.coins === undefined || p.coins === null) p.coins = 0;
    if (p.score === undefined || p.score === null) p.score = 0;
    const updateData = {
      id: p.id,
      tileX: p.tileX,
      tileY: p.tileY,
      name: p.name,
      color: p.color,
      clothes: p.clothes || { shirt: null, pants: null, shoes: null },
      score: p.score,
      coins: p.coins,
      inventory: p.inventory || [],
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false
    };
    if (p.isInvisible) {
      socket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
    checkCollection(socket.id);
  });

  // Equip clothing slot (shirt/pants/shoes + פריטי חנות / התחלה, כולל שיער)
  socket.on('player:equip', (payload) => {
    const p = players[socket.id];
    if (!p || !payload) return;
    const slot = String(payload.slot || '');
    const rawItemId = payload.itemId;
    const isUnequip = rawItemId === null || rawItemId === undefined || rawItemId === '';
    const itemId = isUnequip ? '' : String(rawItemId);

    p.clothes = p.clothes || { shirt: null, pants: null, shoes: null, wings: null };

    // יד / יד שמאל / כובע / גלימה / שיער / כנפיים – פריטי חנות + פריטי התחלה חינמיים (Apple, StarterHat)
    if (['hand', 'offhand', 'hat', 'cape', 'hair', 'wings'].includes(slot)) {
      // אם ביקשו להסיר פריט – אפס את הסלוט
      if (isUnequip) {
        p.clothes[slot] = null;
      } else {
        const isFreeStarter =
          (slot === 'hand' && itemId === 'Apple') ||
          (slot === 'hat' && itemId === 'StarterHat');

        if (!isFreeStarter) {
          if (!p.inventory || !p.inventory.includes(itemId)) return;
        }
        p.clothes[slot] = itemId;
      }
    }
    // חולצות / מכנסיים / נעליים – גם קאטלוג, גם חנות, גם פריטי התחלה
    else if (['shirt','pants','shoes'].includes(slot)) {
      if (isUnequip) {
        // הסר פריט מהסלוט
        p.clothes[slot] = null;
      } else {
        // פריטי התחלה – תמיד מותר
        if ((slot === 'shirt' && itemId === 'StarterShirt') ||
            (slot === 'pants' && itemId === 'StarterPants')) {
          p.clothes[slot] = itemId;
        }
        // פריטים מקטלוג
        else if (CATALOG[slot] && CATALOG[slot].includes(itemId)) {
          p.clothes[slot] = itemId;
        }
        // פריטי חנות (נדירים) – חובה להיות ב-inventory
        else {
          if (!p.inventory || !p.inventory.includes(itemId)) return;
          p.clothes[slot] = itemId;
        }
      }
    } else {
      return;
    }

    // וודא שהמטבעות והניקוד תמיד נשמרים
    if (p.coins === undefined || p.coins === null) p.coins = 0;
    if (p.score === undefined || p.score === null) p.score = 0;
    // שלח עדכון עם כל השדות (כולל coins, score)
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      tileX: p.tileX || 0,
      tileY: p.tileY || 0,
      name: p.name,
      color: p.color,
      clothes: p.clothes,
      score: p.score,
      coins: p.coins,
      inventory: p.inventory || [],
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false,
      isGhost: p.isGhost || false
    };
    persistPlayerToUser(p);
    // אם השחקן בלתי נראה, שלח עדכון רק לבעלים עצמו, אחרת לכולם
    if (p.isInvisible) {
      socket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
  });

  socket.on('chat:message', (msg) => {
    // Check for speedhack - disconnect if detected
    if (checkSpeedhack(socket.id, 'chat:message')) {
      return; // Already disconnected
    }
    
    const p = players[socket.id];
    if (!p) return;
    
    // Check if player is muted
    if (p.isMuted && p.mutedUntil) {
      const now = Date.now();
      if (now < p.mutedUntil) {
        // Still muted - send error message to player
        socket.emit('chat:error', { 
          message: `אתה מושתק עד ${new Date(p.mutedUntil).toLocaleTimeString('he-IL')}` 
        });
        return;
      } else {
        // Mute expired - remove it and notify client
        p.isMuted = false;
        p.mutedUntil = null;
        // Send update to client so admin panel updates
        const updateData = {
          id: p.id,
          x: p.x,
          y: p.y,
          name: p.name,
          color: p.color,
          clothes: p.clothes || { shirt: null, pants: null, shoes: null },
          score: p.score,
          coins: p.coins,
          inventory: p.inventory || [],
          isInvisible: p.isInvisible || false,
          isStarred: p.isStarred || false,
          isMuted: false,
          mutedUntil: null,
          isGhost: p.isGhost || false
        };
        if (p.isInvisible) {
          socket.emit('player:update', updateData);
        } else {
          io.emit('player:update', updateData);
        }
      }
    }
    
    const text = String(msg || '').slice(0, 200);
    if (!text.trim()) return;
    io.emit('chat:message', { id: socket.id, name: p.name, text, ts: Date.now() });
  });

  // Quick Chat (צ'אט מובנה) - הודעות מוכנות שעוברות גם אם המשתמש מושתק
  socket.on('chat:quickMessage', (msg) => {
    // Check for speedhack - disconnect if detected
    if (checkSpeedhack(socket.id, 'chat:quickMessage')) {
      return; // Already disconnected
    }
    
    const p = players[socket.id];
    if (!p) return;
    
    // הודעות מובנות עוברות גם אם המשתמש מושתק
    // אבל בודקים שההודעה היא מהרשימה המורשית
    const allowedMessages = [
      'היי', 'שלום', 'מה נשמע', 'מה קורה', 'הצ\'אט נוטרל', 'אין צ\'אט',
      'תודה', 'בבקשה', 'סליחה', 'כן', 'לא', 'אוקיי', 'מעולה', 'כיף', 'נהדר'
    ];
    
    const text = String(msg || '').trim();
    // וודא שההודעה היא מהרשימה המורשית
    if (!text || !allowedMessages.includes(text)) {
      return; // הודעה לא מורשית - לא שולחים
    }
    
    // שלח את ההודעה המובנית (עוברת גם אם מושתק)
    io.emit('chat:message', { id: socket.id, name: p.name, text, ts: Date.now(), isQuickChat: true });
  });

  // Profile: Update status
  socket.on('profile:updateStatus', (payload = {}) => {
    const p = players[socket.id];
    if (!p || !p.username) return;
    
    const status = String(payload.status || '').slice(0, 100);
    p.status = status;
    
    // Save to database
    persistPlayerToUser(p);
    
    // Send update to all clients
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      name: p.name,
      color: p.color,
      clothes: p.clothes || { shirt: null, pants: null, shoes: null },
      score: p.score,
      coins: p.coins,
      inventory: p.inventory || [],
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false,
      isMuted: p.isMuted || false,
      mutedUntil: p.mutedUntil || null,
      isGhost: p.isGhost || false,
      status: p.status,
      wallPosts: p.wallPosts || []
    };
    
    if (p.isInvisible) {
      socket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
    
    // Also send profile update event
    io.emit('profile:updated', { playerId: p.id, status: p.status });
  });

  // Profile: Add wall post
  socket.on('profile:addWallPost', (payload = {}) => {
    const p = players[socket.id];
    if (!p) return; // Allow posting even without username
    
    const { targetId, text } = payload;
    if (!targetId || !players[targetId] || !text) return;
    
    const targetPlayer = players[targetId];
    if (!targetPlayer.wallPosts) targetPlayer.wallPosts = [];
    
    // Get the author's name - use name if available, otherwise username, otherwise default
    // Make sure we're using the CURRENT player's name, not the target's name
    // Debug: Log to see what we're getting
    const authorName = (p.name && String(p.name).trim()) || (p.username && String(p.username).trim()) || 'שחקן';
    
    // Add wall post
    const post = {
      author: authorName,
      authorId: socket.id,
      text: String(text).slice(0, 200),
      timestamp: Date.now()
    };
    
    // Debug log
    console.log(`Wall post from ${socket.id}: author="${authorName}", p.name="${p.name}", p.username="${p.username}"`);
    
    targetPlayer.wallPosts.push(post);
    
    // Keep only last 50 posts
    if (targetPlayer.wallPosts.length > 50) {
      targetPlayer.wallPosts = targetPlayer.wallPosts.slice(-50);
    }
    
    // Save to database if target has username
    if (targetPlayer.username) {
      persistPlayerToUser(targetPlayer);
    }
    
    // Send update to all clients
    const updateData = {
      id: targetPlayer.id,
      x: targetPlayer.x,
      y: targetPlayer.y,
      name: targetPlayer.name,
      color: targetPlayer.color,
      clothes: targetPlayer.clothes || { shirt: null, pants: null, shoes: null },
      score: targetPlayer.score,
      coins: targetPlayer.coins,
      inventory: targetPlayer.inventory || [],
      isInvisible: targetPlayer.isInvisible || false,
      isStarred: targetPlayer.isStarred || false,
      isMuted: targetPlayer.isMuted || false,
      mutedUntil: targetPlayer.mutedUntil || null,
      isGhost: targetPlayer.isGhost || false,
      status: targetPlayer.status || '',
      wallPosts: targetPlayer.wallPosts
    };
    
    if (targetPlayer.isInvisible) {
      const targetSocket = io.sockets.sockets.get(targetId);
      if (targetSocket) targetSocket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
    
    // Also send profile update event
    io.emit('profile:updated', { playerId: targetId, wallPosts: targetPlayer.wallPosts });
  });

  // Profile: Delete wall post (admin only)
  socket.on('profile:deleteWallPost', (payload = {}) => {
    const p = players[socket.id];
    if (!p || !p.isAdmin) return; // Only admins can delete posts
    
    const { targetId, postTimestamp } = payload;
    if (!targetId || !players[targetId] || !postTimestamp) return;
    
    const targetPlayer = players[targetId];
    if (!targetPlayer.wallPosts || !Array.isArray(targetPlayer.wallPosts)) return;
    
    // Find and remove the post by timestamp
    const initialLength = targetPlayer.wallPosts.length;
    targetPlayer.wallPosts = targetPlayer.wallPosts.filter(post => {
      // Compare timestamps - handle both number and string comparisons
      const postTs = post.timestamp;
      const targetTs = postTimestamp;
      return String(postTs) !== String(targetTs);
    });
    
    // Only update if a post was actually removed
    if (targetPlayer.wallPosts.length < initialLength) {
      console.log(`Deleted wall post from ${targetPlayer.name || targetPlayer.username || targetId}. Remaining posts: ${targetPlayer.wallPosts.length}`);
      // Save to database if target has username
      if (targetPlayer.username) {
        persistPlayerToUser(targetPlayer);
      }
      
      // Send update to all clients
      const updateData = {
        id: targetPlayer.id,
        x: targetPlayer.x,
        y: targetPlayer.y,
        name: targetPlayer.name,
        color: targetPlayer.color,
        clothes: targetPlayer.clothes || { shirt: null, pants: null, shoes: null },
        score: targetPlayer.score,
        coins: targetPlayer.coins,
        inventory: targetPlayer.inventory || [],
        isInvisible: targetPlayer.isInvisible || false,
        isStarred: targetPlayer.isStarred || false,
        isMuted: targetPlayer.isMuted || false,
        mutedUntil: targetPlayer.mutedUntil || null,
        isGhost: targetPlayer.isGhost || false,
        status: targetPlayer.status || '',
        wallPosts: targetPlayer.wallPosts || []
      };
      
      if (targetPlayer.isInvisible) {
        const targetSocket = io.sockets.sockets.get(targetId);
        if (targetSocket) targetSocket.emit('player:update', updateData);
      } else {
        io.emit('player:update', updateData);
      }
      
      // Also send profile update event to all clients
      io.emit('profile:updated', { playerId: targetPlayer.id, wallPosts: targetPlayer.wallPosts });
    } else {
      console.log(`Failed to delete post: post not found or timestamp mismatch. Target timestamp: ${postTimestamp}`);
    }
  });

  socket.on('leaderboard:request', () => {
    socket.emit('leaderboard:update', getLeaderboard());
  });

  // Game: הוסף מטבעות מהמיני משחק
  socket.on('game:addCoins', (payload = {}, cb) => {
    // בדיקת speedhack
    if (checkSpeedhack(socket.id, 'game:addCoins')) {
      if (cb) cb({ success: false, error: 'יותר מדי בקשות' });
      return;
    }
    
    const p = players[socket.id];
    if (!p) {
      if (cb) cb({ success: false, error: 'שחקן לא נמצא' });
      return;
    }
    
    const coins = typeof payload.coins === 'number' ? Math.floor(payload.coins) : 0;
    
    // הגנות נגד צ'יטים:
    // 1. בדיקת סכום תקין
    if (coins <= 0 || coins > 500) { // מקסימום 500 מטבעות בכל פעם (10 מטבעות * 50)
      if (cb) cb({ success: false, error: 'סכום לא תקין' });
      return;
    }
    
    // 2. מעקב אחרי כמות מטבעות שנשלחו - הגבלת מקסימום לדקה
    if (!p.gameCoinsHistory) {
      p.gameCoinsHistory = []; // מערך של timestamps
    }
    
    const now = Date.now();
    const oneMinuteAgo = now - 60000; // 60 שניות
    
    // הסר רשומות ישנות (יותר מדקה)
    p.gameCoinsHistory = p.gameCoinsHistory.filter(ts => ts > oneMinuteAgo);
    
    // חשב את סכום המטבעות שנשלחו בדקה האחרונה
    const coinsInLastMinute = p.gameCoinsHistory.reduce((sum, ts) => {
      // כל timestamp מייצג 50 מטבעות (מטבע אחד)
      return sum + 50;
    }, 0);
    
    // הגבלה: מקסימום 5000 מטבעות לדקה (100 מטבעות במשחק)
    const MAX_COINS_PER_MINUTE = 5000;
    if (coinsInLastMinute + coins > MAX_COINS_PER_MINUTE) {
      if (cb) cb({ success: false, error: 'יותר מדי מטבעות - נסה שוב בעוד רגע' });
      return;
    }
    
    // 3. בדיקת rate limiting - לא יותר מ-10 בקשות לשנייה
    if (!p.gameCoinsRequests) {
      p.gameCoinsRequests = [];
    }
    p.gameCoinsRequests = p.gameCoinsRequests.filter(ts => ts > now - 1000);
    if (p.gameCoinsRequests.length >= 10) {
      if (cb) cb({ success: false, error: 'יותר מדי בקשות - נסה שוב בעוד רגע' });
      return;
    }
    p.gameCoinsRequests.push(now);
    
    // 4. בדיקת סכום הגיוני - כל מטבע = 50, אז הסכום צריך להיות כפולה של 50
    if (coins % 50 !== 0) {
      if (cb) cb({ success: false, error: 'סכום לא תקין' });
      return;
    }
    
    // הוסף מטבעות
    if (p.coins === undefined || p.coins === null) p.coins = 0;
    p.coins = p.coins + coins;
    
    // שמור את ההיסטוריה (כל 50 מטבעות = timestamp אחד)
    const coinsCount = coins / 50; // כמה מטבעות במשחק
    for (let i = 0; i < coinsCount; i++) {
      p.gameCoinsHistory.push(now);
    }
    
    // שמור מיד למסד הנתונים (לפני כל דבר אחר)
    persistPlayerToUser(p);
    
    // שלח עדכון
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      tileX: p.tileX || 0,
      tileY: p.tileY || 0,
      name: p.name,
      color: p.color,
      clothes: p.clothes || { shirt: null, pants: null, shoes: null },
      score: p.score,
      coins: p.coins,
      inventory: p.inventory || [],
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false,
      isGhost: p.isGhost || false
    };
    
    if (p.isInvisible) {
      socket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
    
    io.emit('leaderboard:update', getLeaderboard());
    
    // שלח אישור שהמטבעות נשמרו
    if (cb) cb({ success: true, coins: p.coins });
  });

  // Admin: בקשת רשימת כל המשתמשים הרשומים + סטטוס אונליין
  socket.on('admin:requestUsers', () => {
    if (!isSocketAdmin(socket)) return;
    socket.emit('admin:usersSnapshot', { users: getUsersSnapshot() });
  });

  // Admin: toggle ghost mode (only for admins themselves)
  socket.on('admin:toggleGhost', () => {
    if (!isSocketAdmin(socket)) return;
    const p = players[socket.id];
    if (!p) return;
    
    // Toggle ghost mode
    p.isGhost = !p.isGhost;
    
    // If going into ghost mode, also set invisible
    if (p.isGhost) {
      p.isInvisible = true;
    }
    
    // Update player data
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      tileX: p.tileX || 0,
      tileY: p.tileY || 0,
      name: p.name,
      color: p.color,
      clothes: p.clothes || { shirt: null, pants: null, shoes: null },
      score: p.score,
      coins: p.coins,
      inventory: p.inventory || [],
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false,
      isMuted: p.isMuted || false,
      mutedUntil: p.mutedUntil || null,
      isGhost: p.isGhost || false
    };
    
    // If ghost, only send to the admin themselves (not visible to anyone else)
    if (p.isGhost) {
      socket.emit('player:update', updateData);
      // Remove from ALL other players' view (including other admins)
      io.emit('player:leave', p.id);
    } else {
      // Coming out of ghost mode - broadcast to everyone
      io.emit('player:update', updateData);
      // Also send player:join so others see them again
      socket.broadcast.emit('player:join', updateData);
    }
  });

  // Simple admin controls (trusted client): toggle invisible / star / mute for any player
  socket.on('admin:setFlags', (payload = {}) => {
    if (!isSocketAdmin(socket)) return;
    const { targetId, isInvisible, isStarred, isMuted } = payload;
    if (!targetId || !players[targetId]) return;
    const p = players[targetId];
    if (typeof isInvisible === 'boolean') p.isInvisible = isInvisible;
    if (typeof isStarred === 'boolean') p.isStarred = isStarred;
    if (typeof isMuted === 'boolean') {
      p.isMuted = isMuted;
      if (isMuted) {
        // Mute for 10 minutes
        p.mutedUntil = Date.now() + (10 * 60 * 1000); // 10 minutes in milliseconds
      } else {
        p.mutedUntil = null;
      }
    }
    // שלח עדכון עם כל השדות (כולל isStarred, isInvisible, isMuted)
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      name: p.name,
      color: p.color,
      clothes: p.clothes,
      score: p.score,
      coins: p.coins,
      inventory: p.inventory || [],
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false,
      isMuted: p.isMuted || false,
      mutedUntil: p.mutedUntil || null,
      isGhost: p.isGhost || false
    };
    // אם השחקן בלתי נראה, שלח עדכון רק לבעלים עצמו, אחרת לכולם
    if (p.isInvisible) {
      const targetSocket = io.sockets.sockets.get(targetId);
      if (targetSocket) targetSocket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
  });

  // Admin: הוסף מטבעות לשחקן
  socket.on('admin:addCoins', (payload = {}) => {
    if (!isSocketAdmin(socket)) return;
    const { targetId, amount } = payload;
    if (!targetId || !players[targetId]) return;
    if (typeof amount !== 'number' || amount <= 0) return;

    // אל תאפשר פעולות מנהל שמוסיפות המון מטבעות בבת אחת – זה יכול להיות ניצול או באג
    const safeAmount = Math.min(Math.max(Math.floor(amount), 1), MAX_ADMIN_COINS_PER_OP);

    const p = players[targetId];
    // וודא שהמטבעות הקיימים נשמרים (אם לא מוגדרים, התחל מ-0)
    if (p.coins === undefined || p.coins === null) p.coins = 0;
    p.coins = p.coins + safeAmount;
    if (p.coins < 0) p.coins = 0;
    // שלח עדכון עם כל השדות
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      name: p.name,
      color: p.color,
      clothes: p.clothes,
      score: p.score,
        coins: p.coins,
      inventory: p.inventory || [],
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false
    };
    // אם השחקן בלתי נראה, שלח עדכון רק לבעלים עצמו, אחרת לכולם
    if (p.isInvisible) {
      const targetSocket = io.sockets.sockets.get(targetId);
      if (targetSocket) targetSocket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
    persistPlayerToUser(p);
    // שלח הודעה לשחקן שקיבל את המטבעות
    const targetSocket = io.sockets.sockets.get(targetId);
    if (targetSocket) {
      const fromPlayer = players[socket.id];
      targetSocket.emit('admin:coinsGranted', {
        amount: safeAmount,
        fromId: socket.id,
        fromName: (fromPlayer && fromPlayer.name) || 'מנהל'
      });
    }

    // עדכן את הלוח תוצאות
    io.emit('leaderboard:update', getLeaderboard());
  });

  // Admin: תן לשחקן את כל הפריטים מהחנות בחינם
  socket.on('admin:unlockAllItems', () => {
    if (!isSocketAdmin(socket)) return;
    const p = players[socket.id];
    if (!p) return;

    p.inventory = p.inventory || [];
    const allItemIds = Object.keys(SHOP_ITEMS);

    // הוסף כל פריט מהחנות אם עוד לא קיים בתיק
    allItemIds.forEach(id => {
      if (!p.inventory.includes(id)) {
        p.inventory.push(id);
      }
    });

    // שלח עדכון מלא כולל ה-inventory החדש
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      name: p.name,
      color: p.color,
      clothes: p.clothes,
      score: p.score,
      coins: p.coins,
      inventory: p.inventory,
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false
    };

    if (p.isInvisible) {
      const targetSocket = io.sockets.sockets.get(socket.id);
      if (targetSocket) targetSocket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }

    persistPlayerToUser(p);
    io.emit('leaderboard:update', getLeaderboard());
  });

  socket.on('shop:buy', (itemId) => {
    const p = players[socket.id];
    if (!p || !itemId) return;
    
    const item = SHOP_ITEMS[itemId];
    if (!item) return; // Item doesn't exist
    
    p.coins = p.coins || 0;
    if (p.coins < item.cost) return; // Not enough money
    
    p.inventory = p.inventory || [];
    if (p.inventory.includes(itemId)) return; // Already owned
    
    // Transaction
    p.coins -= item.cost;
    if (p.coins < 0) p.coins = 0;
    p.inventory.push(itemId);
    
    // Send update
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      name: p.name,
      color: p.color,
      clothes: p.clothes,
      score: p.score,
      coins: p.coins,
      inventory: p.inventory,
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false
    };
    
    if (p.isInvisible) {
      const targetSocket = io.sockets.sockets.get(socket.id);
      if (targetSocket) targetSocket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
    
    persistPlayerToUser(p);
    // Update leaderboard
    io.emit('leaderboard:update', getLeaderboard());
  });

  // Get spin status (how many spins remaining) - always use SERVER time
  socket.on('spinwheel:getStatus', (data, cb) => {
    const p = players[socket.id];
    if (!p || !p.username) {
      if (cb) cb({ remaining: 0, used: 0, cooldownUntil: null, timeRemaining: 0, serverTime: Date.now() });
      return;
    }
    
    // Always recalculate based on current SERVER time (prevents speedhack)
    const spinCheck = canUserSpin(p.username);
    if (cb) {
      // Send server's current time so client can calculate countdown correctly
      const serverTime = Date.now();
      cb({
        remaining: spinCheck.remaining,
        used: spinCheck.used || 0,
        isAdmin: ADMIN_USERNAMES.has(p.username),
        cooldownUntil: spinCheck.cooldownUntil || null,
        timeRemaining: spinCheck.timeRemaining || 0,
        serverTime: spinCheck.serverTime || serverTime // Server's current time
      });
    }
  });

  // Request to spin (server validates and determines prize)
  socket.on('spinwheel:request', (data, cb) => {
    const p = players[socket.id];
    if (!p || !p.username) {
      if (cb) cb({ success: false, error: 'יש להתחבר כדי להשתמש בגלגל המזל' });
      return;
    }
    
    // Check if user can spin (3 spins per day, admins unlimited)
    const spinCheck = canUserSpin(p.username);
    if (!spinCheck.canSpin) {
      if (cb) {
        const serverTime = Date.now();
        cb({
          success: false,
          error: `השתמשת בכל ה-spins שלך (3/3). חכה 24 שעות כדי לקבל 3 spins חדשים!`,
          remaining: 0,
          used: spinCheck.used || 3,
          cooldownUntil: spinCheck.cooldownUntil || null,
          timeRemaining: spinCheck.timeRemaining || 0,
          serverTime: spinCheck.serverTime || serverTime // Server's current time
        });
      }
      return;
    }
    
    // Server determines the prize randomly for security
    const validPrizes = [50, 100, 200, 300, 400, 500];
    const prizeIndex = Math.floor(Math.random() * validPrizes.length);
    const prize = validPrizes[prizeIndex];
    
    // Record the spin BEFORE giving prize (to prevent double-spinning)
    recordSpin(p.username);
    
    // Give prize to player
    p.coins = (p.coins || 0) + prize;
    
    if (p.coins === undefined || p.coins === null) p.coins = 0;
    if (p.score === undefined || p.score === null) p.score = 0;
    
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      tileX: p.tileX || 0,
      tileY: p.tileY || 0,
      name: p.name,
      color: p.color,
      clothes: p.clothes || { shirt: null, pants: null, shoes: null },
      score: p.score,
      coins: p.coins,
      inventory: p.inventory || [],
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false
    };
    
    if (p.isInvisible) {
      socket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
    
    persistPlayerToUser(p);
    
    // Get updated spin count - always recalculate based on SERVER time
    const updatedSpinCheck = canUserSpin(p.username);
    const serverTime = Date.now();
    
    // Send confirmation to player
    if (cb) {
      cb({
        success: true,
        prize,
        coins: p.coins,
        remaining: updatedSpinCheck.remaining,
        used: updatedSpinCheck.used || 0,
        cooldownUntil: updatedSpinCheck.cooldownUntil || null,
        timeRemaining: updatedSpinCheck.timeRemaining || 0,
        serverTime: updatedSpinCheck.serverTime || serverTime // Server's current time
      });
    }
    
    // Also emit result event for UI updates
    socket.emit('spinwheel:result', {
      success: true,
      prize,
      coins: p.coins,
      remaining: updatedSpinCheck.remaining,
      used: updatedSpinCheck.used || 0,
      cooldownUntil: updatedSpinCheck.cooldownUntil || null,
      timeRemaining: updatedSpinCheck.timeRemaining || 0,
      serverTime: updatedSpinCheck.serverTime || serverTime // Server's current time
    });
    
    // Update leaderboard
    io.emit('leaderboard:update', getLeaderboard());
  });

  // Spin wheel - give player coins as prize (DEPRECATED - kept for backward compatibility)
  socket.on('spinwheel:spin', (data) => {
    const p = players[socket.id];
    if (!p || !p.username) {
      socket.emit('spinwheel:result', {
        success: false,
        error: 'יש להתחבר כדי להשתמש בגלגל המזל'
      });
      return;
    }
    
    // Check if user can spin (3 spins per day, admins unlimited)
    const spinCheck = canUserSpin(p.username);
    if (!spinCheck.canSpin) {
      socket.emit('spinwheel:result', {
        success: false,
        error: `השתמשת בכל ה-spins שלך להיום (3/3). חזור מחר!`,
        remaining: 0,
        used: spinCheck.used || 3
      });
      return;
    }
    
    // Validate prize amount (server-side validation - ignore client value)
    const validPrizes = [50, 100, 200, 300, 400, 500];
    // Server determines the prize randomly for security
    const prizeIndex = Math.floor(Math.random() * validPrizes.length);
    const prize = validPrizes[prizeIndex];
    
    // Record the spin BEFORE giving prize (to prevent double-spinning)
    recordSpin(p.username);
    
    // Give prize to player
    p.coins = (p.coins || 0) + prize;
    
    if (p.coins === undefined || p.coins === null) p.coins = 0;
    if (p.score === undefined || p.score === null) p.score = 0;
    
    const updateData = {
      id: p.id,
      x: p.x,
      y: p.y,
      tileX: p.tileX || 0,
      tileY: p.tileY || 0,
      name: p.name,
      color: p.color,
      clothes: p.clothes || { shirt: null, pants: null, shoes: null },
      score: p.score,
      coins: p.coins,
      inventory: p.inventory || [],
      isInvisible: p.isInvisible || false,
      isStarred: p.isStarred || false
    };
    
    if (p.isInvisible) {
      socket.emit('player:update', updateData);
    } else {
      io.emit('player:update', updateData);
    }
    
    persistPlayerToUser(p);
    
    // Get updated spin count
    const updatedSpinCheck = canUserSpin(p.username);
    
    // Send confirmation to player
    socket.emit('spinwheel:result', {
      success: true,
      prize,
      coins: p.coins,
      remaining: updatedSpinCheck.remaining,
      used: updatedSpinCheck.used || 0
    });
    
    // Update leaderboard
    io.emit('leaderboard:update', getLeaderboard());
  });

  // Friends system
  socket.on('friends:sendRequest', (payload) => {
    const p = players[socket.id];
    if (!p || !payload || !payload.targetId) return;
    
    const targetId = payload.targetId;
    const target = players[targetId];
    if (!target || targetId === socket.id) return;
    
    // בדוק אם כבר חברים או שיש בקשה
    const user = usersDb[p.username] || {};
    const friends = Array.isArray(user.friends) ? user.friends : [];
    const friendRequests = user.friendRequests || { sent: [], received: [] };
    
    // המר ל-usernames אם צריך
    const targetUsername = target.username;
    const friendsUsernames = friends.map(fid => {
      const fp = Object.values(players).find(pl => pl.id === fid);
      return fp ? fp.username : (usersDb[fid] ? fid : fid);
    });
    
    if (friendsUsernames.includes(targetUsername) || friendRequests.sent.includes(targetUsername)) {
      return; // כבר חברים או יש בקשה
    }
    
    // הוסף בקשה (שמור כ-username)
    friendRequests.sent = friendRequests.sent || [];
    if (!friendRequests.sent.includes(targetUsername)) {
      friendRequests.sent.push(targetUsername);
    }
    
    // עדכן ב-DB
    usersDb[p.username] = {
      ...user,
      friends: friendsUsernames,
      friendRequests
    };
    saveUsersDb();
    
    // שלח הודעה לשחקן המטרה
    const targetUser = usersDb[targetUsername] || {};
    const targetFriendRequests = targetUser.friendRequests || { sent: [], received: [] };
    targetFriendRequests.received = targetFriendRequests.received || [];
    if (!targetFriendRequests.received.includes(p.username)) {
      targetFriendRequests.received.push(p.username);
    }
    
    usersDb[targetUsername] = {
      ...targetUser,
      friendRequests: targetFriendRequests
    };
    saveUsersDb();
    
    // עדכן את שני השחקנים
    const friendsData = friendsUsernames.map(friendUsername => {
      const friendUser = usersDb[friendUsername] || {};
      const friendPlayer = Object.values(players).find(pl => pl.username === friendUsername);
      return {
        username: friendUsername,
        name: friendPlayer ? friendPlayer.name : friendUsername,
        isOnline: !!friendPlayer
      };
    });
    
    socket.emit('friends:update', {
      friends: friendsUsernames,
      friendsData: friendsData,
      sentRequests: friendRequests.sent,
      receivedRequests: friendRequests.received || []
    });
    
    const targetSocket = io.sockets.sockets.get(targetId);
    if (targetSocket) {
      const targetFriends = Array.isArray(targetUser.friends) ? targetUser.friends : [];
      const targetFriendsData = targetFriends.map(friendUsername => {
        const friendUser = usersDb[friendUsername] || {};
        const friendPlayer = Object.values(players).find(pl => pl.username === friendUsername);
        return {
          username: friendUsername,
          name: friendPlayer ? friendPlayer.name : friendUsername,
          isOnline: !!friendPlayer
        };
      });
      
      targetSocket.emit('friends:update', {
        friends: targetFriends,
        friendsData: targetFriendsData,
        sentRequests: targetFriendRequests.sent || [],
        receivedRequests: targetFriendRequests.received
      });
    }
  });
  
  socket.on('friends:acceptRequest', (payload) => {
    const p = players[socket.id];
    if (!p || !payload || !payload.requestId) return;
    
    const requestId = payload.requestId;
    const user = usersDb[p.username] || {};
    const friends = Array.isArray(user.friends) ? user.friends : [];
    const friendRequests = user.friendRequests || { sent: [], received: [] };
    
    // מצא את ה-username של המבקש (יכול להיות socket.id או username)
    let requesterUsername = requestId;
    const requester = players[requestId];
    if (requester) {
      requesterUsername = requester.username;
    } else if (!usersDb[requestId]) {
      // אם זה לא socket.id ולא username, נסה למצוא לפי socket.id
      const foundPlayer = Object.values(players).find(pl => pl.id === requestId);
      if (foundPlayer) {
        requesterUsername = foundPlayer.username;
      } else {
        return; // לא מצאנו את המבקש
      }
    }
    
    // בדוק אם יש בקשה
    if (!friendRequests.received || !friendRequests.received.includes(requesterUsername)) {
      return;
    }
    
    // הסר מהבקשות והוסף לחברים (שמור כ-username)
    friendRequests.received = friendRequests.received.filter(id => id !== requesterUsername);
    if (!friends.includes(requesterUsername)) {
      friends.push(requesterUsername);
    }
    
    // עדכן את השחקן השני
    const requesterUser = usersDb[requesterUsername] || {};
    const requesterFriends = Array.isArray(requesterUser.friends) ? requesterUser.friends : [];
    const requesterFriendRequests = requesterUser.friendRequests || { sent: [], received: [] };
    
    requesterFriendRequests.sent = requesterFriendRequests.sent.filter(id => id !== p.username);
    if (!requesterFriends.includes(p.username)) {
      requesterFriends.push(p.username);
    }
    
    usersDb[requesterUsername] = {
      ...requesterUser,
      friends: requesterFriends,
      friendRequests: requesterFriendRequests
    };
    saveUsersDb();
    
    // עדכן את השחקן השני אם הוא מחובר
    const requesterSocket = requester ? io.sockets.sockets.get(requester.id) : null;
    if (requesterSocket) {
      const requesterFriendsData = requesterFriends.map(friendUsername => {
        const friendUser = usersDb[friendUsername] || {};
        const friendPlayer = Object.values(players).find(pl => pl.username === friendUsername);
        return {
          username: friendUsername,
          name: friendPlayer ? friendPlayer.name : friendUsername,
          isOnline: !!friendPlayer
        };
      });
      
      requesterSocket.emit('friends:update', {
        friends: requesterFriends,
        friendsData: requesterFriendsData,
        sentRequests: requesterFriendRequests.sent,
        receivedRequests: requesterFriendRequests.received || []
      });
    }
    
    // עדכן את השחקן הנוכחי
    usersDb[p.username] = {
      ...user,
      friends,
      friendRequests
    };
    saveUsersDb();
    
    const friendsData = friends.map(friendUsername => {
      const friendUser = usersDb[friendUsername] || {};
      const friendPlayer = Object.values(players).find(pl => pl.username === friendUsername);
      return {
        username: friendUsername,
        name: friendPlayer ? friendPlayer.name : friendUsername,
        isOnline: !!friendPlayer
      };
    });
    
    socket.emit('friends:update', {
      friends,
      friendsData: friendsData,
      sentRequests: friendRequests.sent || [],
      receivedRequests: friendRequests.received
    });
  });
  
  socket.on('friends:rejectRequest', (payload) => {
    const p = players[socket.id];
    if (!p || !payload || !payload.requestId) return;
    
    const requestId = payload.requestId;
    const user = usersDb[p.username] || {};
    const friendRequests = user.friendRequests || { sent: [], received: [] };
    
    // מצא את ה-username של המבקש
    let requesterUsername = requestId;
    const requester = players[requestId];
    if (requester) {
      requesterUsername = requester.username;
    } else if (!usersDb[requestId]) {
      const foundPlayer = Object.values(players).find(pl => pl.id === requestId);
      if (foundPlayer) {
        requesterUsername = foundPlayer.username;
      } else {
        requesterUsername = requestId; // נניח שזה username
      }
    }
    
    // הסר מהבקשות
    if (friendRequests.received) {
      friendRequests.received = friendRequests.received.filter(id => id !== requesterUsername);
    }
    
    // עדכן את השחקן השני
    const requesterUser = usersDb[requesterUsername] || {};
    const requesterFriendRequests = requesterUser.friendRequests || { sent: [], received: [] };
    
    if (requesterFriendRequests.sent) {
      requesterFriendRequests.sent = requesterFriendRequests.sent.filter(id => id !== p.username);
    }
    
    usersDb[requesterUsername] = {
      ...requesterUser,
      friendRequests: requesterFriendRequests
    };
    saveUsersDb();
    
    const requesterSocket = requester ? io.sockets.sockets.get(requester.id) : null;
    if (requesterSocket) {
      const requesterFriends = Array.isArray(requesterUser.friends) ? requesterUser.friends : [];
      const requesterFriendsData = requesterFriends.map(friendUsername => {
        const friendUser = usersDb[friendUsername] || {};
        const friendPlayer = Object.values(players).find(pl => pl.username === friendUsername);
        return {
          username: friendUsername,
          name: friendPlayer ? friendPlayer.name : friendUsername,
          isOnline: !!friendPlayer
        };
      });
      
      requesterSocket.emit('friends:update', {
        friends: requesterFriends,
        friendsData: requesterFriendsData,
        sentRequests: requesterFriendRequests.sent,
        receivedRequests: requesterFriendRequests.received || []
      });
    }
    
    usersDb[p.username] = {
      ...user,
      friendRequests
    };
    saveUsersDb();
    
    const friends = Array.isArray(user.friends) ? user.friends : [];
    const friendsData = friends.map(friendUsername => {
      const friendUser = usersDb[friendUsername] || {};
      const friendPlayer = Object.values(players).find(pl => pl.username === friendUsername);
      return {
        username: friendUsername,
        name: friendPlayer ? friendPlayer.name : friendUsername,
        isOnline: !!friendPlayer
      };
    });
    
    socket.emit('friends:update', {
      friends: friends,
      friendsData: friendsData,
      sentRequests: friendRequests.sent || [],
      receivedRequests: friendRequests.received
    });
  });
  
  socket.on('friends:remove', (payload) => {
    const p = players[socket.id];
    if (!p || !payload || !payload.friendId) return;
    
    const friendId = payload.friendId;
    const user = usersDb[p.username] || {};
    const friends = Array.isArray(user.friends) ? user.friends : [];
    
    // מצא את ה-username של החבר
    let friendUsername = friendId;
    const friend = players[friendId];
    if (friend) {
      friendUsername = friend.username;
    } else if (!usersDb[friendId]) {
      const foundPlayer = Object.values(players).find(pl => pl.id === friendId);
      if (foundPlayer) {
        friendUsername = foundPlayer.username;
      } else {
        friendUsername = friendId; // נניח שזה username
      }
    }
    
    // הסר מהחברים (עובד עם usernames)
    const updatedFriends = friends.filter(id => id !== friendUsername);
    
    // עדכן את השחקן השני
    const friendUser = usersDb[friendUsername] || {};
    const friendFriends = Array.isArray(friendUser.friends) ? friendUser.friends : [];
    const updatedFriendFriends = friendFriends.filter(id => id !== p.username);
    
    usersDb[friendUsername] = {
      ...friendUser,
      friends: updatedFriendFriends
    };
    saveUsersDb();
    
    const friendSocket = friend ? io.sockets.sockets.get(friend.id) : null;
    if (friendSocket) {
      const friendFriendsData = updatedFriendFriends.map(fUsername => {
        const fUser = usersDb[fUsername] || {};
        const fPlayer = Object.values(players).find(pl => pl.username === fUsername);
        return {
          username: fUsername,
          name: fPlayer ? fPlayer.name : fUsername,
          isOnline: !!fPlayer
        };
      });
      
      friendSocket.emit('friends:update', {
        friends: updatedFriendFriends,
        friendsData: friendFriendsData,
        sentRequests: (friendUser.friendRequests || {}).sent || [],
        receivedRequests: (friendUser.friendRequests || {}).received || []
      });
    }
    
    usersDb[p.username] = {
      ...user,
      friends: updatedFriends
    };
    saveUsersDb();
    
    const friendsData = updatedFriends.map(fUsername => {
      const fUser = usersDb[fUsername] || {};
      const fPlayer = Object.values(players).find(pl => pl.username === fUsername);
      return {
        username: fUsername,
        name: fPlayer ? fPlayer.name : fUsername,
        isOnline: !!fPlayer
      };
    });
    
    socket.emit('friends:update', {
      friends: updatedFriends,
      friendsData: friendsData,
      sentRequests: (user.friendRequests || {}).sent || [],
      receivedRequests: (user.friendRequests || {}).received || []
    });
  });

  // Trade system
  socket.on('trade:request', (payload = {}) => {
    const p = players[socket.id];
    const targetId = payload.targetId;
    if (!p || !targetId) return;
    if (socket.id === targetId) return;
    const target = players[targetId];
    if (!target) {
      socket.emit('trade:error', { message: 'השחקן אינו מחובר.' });
      return;
    }
    if (getTradeByPlayerId(socket.id)) {
      socket.emit('trade:error', { message: 'כבר יש לך החלפה פעילה.' });
      return;
    }
    if (getTradeByPlayerId(targetId)) {
      socket.emit('trade:error', { message: 'לשחקן יש החלפה פעילה אחרת.' });
      return;
    }
    let pending = pendingTradeRequests.get(targetId);
    if (!pending) {
      pending = new Set();
      pendingTradeRequests.set(targetId, pending);
    }
    if (pending.has(socket.id)) {
      socket.emit('trade:error', { message: 'כבר שלחת בקשת החלפה לשחקן זה.' });
      return;
    }
    pending.add(socket.id);
    const targetSocket = io.sockets.sockets.get(targetId);
    if (targetSocket) {
      targetSocket.emit('trade:request', {
        fromId: socket.id,
        fromName: p.name || p.username || 'שחקן'
      });
    }
  });

  socket.on('trade:response', (payload = {}) => {
    const p = players[socket.id];
    const requesterId = payload.fromId;
    const accept = !!payload.accept;
    if (!p || !requesterId) return;
    const requester = players[requesterId];
    const pending = pendingTradeRequests.get(socket.id);
    if (!pending || !pending.has(requesterId)) {
      socket.emit('trade:error', { message: 'אין בקשת החלפה פעילה.' });
      return;
    }
    removePendingRequest(socket.id, requesterId);
    if (!requester) {
      socket.emit('trade:error', { message: 'השחקן כבר לא מחובר.' });
      return;
    }
    const requesterSocket = io.sockets.sockets.get(requesterId);
    if (!accept) {
      if (requesterSocket) {
        requesterSocket.emit('trade:cancel', { reason: `${p.name || p.username || 'השחקן'} דחה את ההחלפה.` });
      }
      return;
    }
    if (getTradeByPlayerId(socket.id) || getTradeByPlayerId(requesterId)) {
      socket.emit('trade:error', { message: 'לא ניתן להתחיל החלפה כרגע.' });
      if (requesterSocket) requesterSocket.emit('trade:error', { message: 'לא ניתן להתחיל החלפה כרגע.' });
      return;
    }
    const tradeId = crypto.randomUUID ? crypto.randomUUID() : `trade_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const trade = {
      id: tradeId,
      players: [socket.id, requesterId],
      items: {
        [socket.id]: [],
        [requesterId]: []
      },
      confirmed: {
        [socket.id]: false,
        [requesterId]: false
      }
    };
    activeTrades.set(tradeId, trade);
    playerTrades.set(socket.id, tradeId);
    playerTrades.set(requesterId, tradeId);
    broadcastTradeUpdate(trade, 'trade:start');
  });

  socket.on('trade:addItem', (payload = {}) => {
    const trade = payload.tradeId ? activeTrades.get(payload.tradeId) : getTradeByPlayerId(socket.id);
    const itemId = payload.itemId;
    if (!trade || !itemId) return;
    if (!trade.players.includes(socket.id)) return;
    const player = players[socket.id];
    if (!player) return;
    player.inventory = Array.isArray(player.inventory) ? player.inventory : [];
    if (!player.inventory.includes(itemId)) {
      socket.emit('trade:error', { message: 'הפריט אינו נמצא בתיק שלך.' });
      return;
    }
  if (isItemEquipped(player, itemId)) {
    socket.emit('trade:error', { message: 'הסר את הפריט מהלבוש לפני החלפה.' });
    return;
  }
    trade.items[socket.id] = trade.items[socket.id] || [];
    if (trade.items[socket.id].includes(itemId)) return;
    trade.items[socket.id].push(itemId);
    trade.players.forEach(id => trade.confirmed[id] = false);
    broadcastTradeUpdate(trade);
  });

  socket.on('trade:removeItem', (payload = {}) => {
    const trade = payload.tradeId ? activeTrades.get(payload.tradeId) : getTradeByPlayerId(socket.id);
    const itemId = payload.itemId;
    if (!trade || !itemId) return;
    if (!trade.players.includes(socket.id)) return;
    trade.items[socket.id] = trade.items[socket.id] || [];
    trade.items[socket.id] = trade.items[socket.id].filter(id => id !== itemId);
    trade.players.forEach(id => trade.confirmed[id] = false);
    broadcastTradeUpdate(trade);
  });

  socket.on('trade:confirm', (payload = {}) => {
    const trade = payload.tradeId ? activeTrades.get(payload.tradeId) : getTradeByPlayerId(socket.id);
    if (!trade) return;
    if (!trade.players.includes(socket.id)) return;
    trade.confirmed[socket.id] = true;
    broadcastTradeUpdate(trade);
    const [aId, bId] = trade.players;
    if (trade.confirmed[aId] && trade.confirmed[bId]) {
      finalizeTrade(trade);
    }
  });

  socket.on('trade:cancel', (payload = {}) => {
    const trade = payload.tradeId ? activeTrades.get(payload.tradeId) : getTradeByPlayerId(socket.id);
    if (!trade) return;
    if (!trade.players.includes(socket.id)) return;
    cancelTrade(trade.id, 'ההחלפה בוטלה על ידי אחד המשתתפים.');
  });

  socket.on('disconnect', () => {
    const p = players[socket.id];
    if (p) {
      persistPlayerToUser(p);
      
      // נקה היסטוריית מטבעות מהמשחק (למניעת זיכרון מיותר)
      if (p.gameCoinsHistory) {
        delete p.gameCoinsHistory;
      }
      if (p.gameCoinsRequests) {
        delete p.gameCoinsRequests;
      }
      
      const disconnectedUsername = p.username;
      delete players[socket.id];
      if (disconnectedUsername) {
        notifyFriendsStatusChange(disconnectedUsername);
      }
      const existingTrade = getTradeByPlayerId(socket.id);
      if (existingTrade) {
        cancelTrade(existingTrade.id, 'ההחלפה בוטלה כי אחד השחקנים התנתק.');
      }
    }
    pendingTradeRequests.delete(socket.id);
    cleanupPendingRequestsForRequester(socket.id);
    
    // Clean up speedhack tracking data
    if (socketRequestTimes[socket.id]) {
      delete socketRequestTimes[socket.id];
    }
    
    socket.broadcast.emit('player:leave', socket.id);
    io.emit('leaderboard:update', getLeaderboard());
  });
});

app.get('/healthz', (_, res) => res.send('ok'));

server.listen(PORT, () => {
  console.log(`Listening on http://localhost:${PORT}`);
});

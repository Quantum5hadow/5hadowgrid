import { TILE, COLS, ROWS, isWall, isPassable, pointInCone, findPath, distPx, explodeWall, FLOOR } from './map.js';
import * as Input from './input.js';
import * as Audio from './audio.js';

const PLAYER_SPEED = 140;
const DASH_SPEED_MULT = 3.5;
const DASH_DURATION = 0.15;
const DASH_COOLDOWN = 1.8;
const ENEMY_SPEED_BASE = 85;
const CHASE_SPEED_MULT = 1.8;
const CHASE_MEMORY = 6.0;
const SEARCH_DURATION = 3.5;
const W = 700;
const H = 500;

const BOMB_FUSE = 2.0;
const BOMB_RANGE_BASE = 2;
const EXPLOSION_DURATION = 0.4;

const HEARING_RANGE = 140;
const HEARING_DASH_RANGE = 220;
const ALERT_PROPAGATION_RANGE = 160;

const COLLECTIBLE_TYPES = [
    { type: 'shard', points: 100, color: '#ffcc00', glowColor: 'rgba(255,204,0,' },
    { type: 'diamond', points: 250, color: '#00ffff', glowColor: 'rgba(0,255,255,' },
    { type: 'power_cell', points: 300, color: '#ff6600', glowColor: 'rgba(255,102,0,' },
    { type: 'skull', points: 400, color: '#cc44ff', glowColor: 'rgba(204,68,255,' },
    { type: 'star', points: 500, color: '#ff2266', glowColor: 'rgba(255,34,102,' }
];

const POWERUP_TYPES = ['bomb_range', 'extra_bomb', 'speed_boost', 'shield'];
const ENEMY_VARIANTS = ['patrol', 'hunter', 'bomber'];

let stepAccumulator = 0;
let playerIsMoving = false;

export function createPlayer() {
    return {
        x: 1.5 * TILE,
        y: 1.5 * TILE,
        r: 5,
        dashTimer: 0,
        dashCooldown: 0,
        isDashing: false,
        dashTrail: [],
        alive: true,
        deathTimer: 0,
        deathParticles: [],
        maxBombs: 2,
        activeBombs: 0,
        bombRange: BOMB_RANGE_BASE,
        speedBoost: false,
        speedBoostTimer: 0,
        shield: false,
        shieldTimer: 0
    };
}

export function createEnemy(cell, level, index) {
    const angle = Math.random() * Math.PI * 2;
    const variant = ENEMY_VARIANTS[index % ENEMY_VARIANTS.length];
    let speed = ENEMY_SPEED_BASE + level * 10;
    let coneAngle = Math.PI * (0.35 + Math.min(level * 0.025, 0.18));
    let coneLen = 100 + level * 12;
    let hearingMult = 1.0;

    if (variant === 'hunter') {
        speed *= 1.3;
        coneAngle *= 1.2;
        coneLen *= 1.3;
        hearingMult = 1.5;
    } else if (variant === 'bomber') {
        speed *= 0.9;
        coneLen *= 0.8;
        hearingMult = 0.8;
    }

    return {
        x: cell.x,
        y: cell.y,
        angle,
        turnSpeed: (0.8 + Math.random() * 0.8) * (Math.random() < 0.5 ? 1 : -1),
        speed,
        coneAngle,
        coneLen,
        variant,
        hearingMult,
        state: 'patrol',
        patrolPath: null,
        patrolIdx: 0,
        patrolStuckTimer: 0,
        patrolRecalcTimer: 0,
        chaseTimer: 0,
        chasePath: null,
        chasePathIdx: 0,
        lastKnownX: 0,
        lastKnownY: 0,
        searchTimer: 0,
        investigateX: -1,
        investigateY: -1,
        bomberTimer: 3 + Math.random() * 4,
        px: cell.x * TILE + TILE / 2,
        py: cell.y * TILE + TILE / 2,
        dead: false,
        alertCooldown: 0
    };
}

export function createShard(cell, index) {
    const typeData = COLLECTIBLE_TYPES[index % COLLECTIBLE_TYPES.length];
    return {
        x: cell.x, y: cell.y,
        pulse: Math.random() * Math.PI * 2,
        collected: false,
        ctype: typeData.type,
        points: typeData.points,
        color: typeData.color,
        glowColor: typeData.glowColor
    };
}

export function createBomb(tileX, tileY, range, isEnemy) {
    return { tx: tileX, ty: tileY, fuse: BOMB_FUSE, range, isEnemy: isEnemy || false, exploded: false };
}

export function createExplosion(tileX, tileY) {
    return { tx: tileX, ty: tileY, timer: EXPLOSION_DURATION };
}

export function createPowerup(tileX, tileY, type) {
    return { tx: tileX, ty: tileY, type, collected: false, pulse: Math.random() * Math.PI * 2 };
}

export function updatePlayer(player, walls, dt) {
    if (!player.alive) {
        player.deathTimer += dt;
        for (const p of player.deathParticles) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            p.vx *= 0.96;
            p.vy *= 0.96;
        }
        return;
    }

    let mx = 0, my = 0;
    if (Input.isDown('w') || Input.isDown('W') || Input.isDown('ArrowUp')) my = -1;
    if (Input.isDown('s') || Input.isDown('S') || Input.isDown('ArrowDown')) my = 1;
    if (Input.isDown('a') || Input.isDown('A') || Input.isDown('ArrowLeft')) mx = -1;
    if (Input.isDown('d') || Input.isDown('D') || Input.isDown('ArrowRight')) mx = 1;
    if (mx !== 0 && my !== 0) { mx *= 0.707; my *= 0.707; }

    if (player.dashCooldown > 0) {
        player.dashCooldown -= dt;
        if (player.dashCooldown < 0) player.dashCooldown = 0;
    }

    if (Input.wasPressed(' ') && player.dashCooldown <= 0 && (mx !== 0 || my !== 0)) {
        player.isDashing = true;
        player.dashTimer = DASH_DURATION;
        player.dashCooldown = DASH_COOLDOWN;
        player.dashTrail = [];
        Audio.playDash();
    }

    if (player.isDashing) {
        player.dashTimer -= dt;
        if (player.dashTimer <= 0) { player.isDashing = false; player.dashTimer = 0; }
    }

    if (player.speedBoostTimer > 0) {
        player.speedBoostTimer -= dt;
        if (player.speedBoostTimer <= 0) { player.speedBoost = false; player.speedBoostTimer = 0; }
    }

    if (player.shieldTimer > 0) {
        player.shieldTimer -= dt;
        if (player.shieldTimer <= 0) { player.shield = false; player.shieldTimer = 0; }
    }

    let speedMult = player.isDashing ? DASH_SPEED_MULT : 1;
    if (player.speedBoost) speedMult *= 1.4;
    const speed = PLAYER_SPEED * speedMult;
    const isMoving = mx !== 0 || my !== 0;
    playerIsMoving = isMoving;
    const nx = player.x + mx * speed * dt;
    const ny = player.y + my * speed * dt;
    const r = player.r;

    if (!isWall(walls, nx - r, player.y - r) && !isWall(walls, nx + r, player.y - r) &&
        !isWall(walls, nx - r, player.y + r) && !isWall(walls, nx + r, player.y + r)) {
        player.x = nx;
    }

    if (!isWall(walls, player.x - r, ny - r) && !isWall(walls, player.x + r, ny - r) &&
        !isWall(walls, player.x - r, ny + r) && !isWall(walls, player.x + r, ny + r)) {
        player.y = ny;
    }

    player.x = Math.max(r, Math.min(W - r, player.x));
    player.y = Math.max(r, Math.min(H - r, player.y));

    if (player.isDashing) {
        player.dashTrail.push({ x: player.x, y: player.y, alpha: 1.0 });
        if (player.dashTrail.length > 8) player.dashTrail.shift();
    }

    for (let i = player.dashTrail.length - 1; i >= 0; i--) {
        player.dashTrail[i].alpha -= dt * 6;
        if (player.dashTrail[i].alpha <= 0) player.dashTrail.splice(i, 1);
    }

    if (isMoving && !player.isDashing) {
        stepAccumulator += dt;
        if (stepAccumulator > 0.22) { stepAccumulator = 0; Audio.playStep(); }
    }
}

export function tryPlaceBomb(player, bombs) {
    if (!player.alive) return null;
    if (player.activeBombs >= player.maxBombs) return null;
    const tx = Math.floor(player.x / TILE);
    const ty = Math.floor(player.y / TILE);
    for (const b of bombs) {
        if (b.tx === tx && b.ty === ty && !b.exploded) return null;
    }
    player.activeBombs++;
    return createBomb(tx, ty, player.bombRange, false);
}

export function updateBombs(bombs, explosions, walls, enemies, player, powerups, dt) {
    let killedEnemies = 0;
    let playerHit = false;

    for (const b of bombs) {
        if (b.exploded) continue;
        b.fuse -= dt;
        if (b.fuse <= 0) {
            b.exploded = true;
            if (!b.isEnemy) player.activeBombs = Math.max(0, player.activeBombs - 1);
            detonateBomb(b, explosions, walls, powerups);
            killedEnemies += checkExplosionHits(explosions, enemies);
        }
    }

    for (let i = explosions.length - 1; i >= 0; i--) {
        explosions[i].timer -= dt;
        if (explosions[i].timer <= 0) explosions.splice(i, 1);
    }

    for (const ex of explosions) {
        const px = ex.tx * TILE + TILE / 2;
        const py = ex.ty * TILE + TILE / 2;
        if (player.alive && !player.isDashing && distPx(player.x, player.y, px, py) < TILE * 0.8) {
            if (!player.shield) playerHit = true;
        }
    }

    return { killedEnemies, playerHit };
}

function detonateBomb(bomb, explosions, walls, powerups) {
    explosions.push(createExplosion(bomb.tx, bomb.ty));
    Audio.playDeath();
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
        for (let i = 1; i <= bomb.range; i++) {
            const nx = bomb.tx + dx * i;
            const ny = bomb.ty + dy * i;
            if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) break;
            if (walls[ny][nx] === 1) break;
            if (walls[ny][nx] === 2) {
                explodeWall(walls, nx, ny);
                explosions.push(createExplosion(nx, ny));
                if (Math.random() < 0.35) {
                    const ptype = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
                    powerups.push(createPowerup(nx, ny, ptype));
                }
                break;
            }
            explosions.push(createExplosion(nx, ny));
        }
    }
}

function checkExplosionHits(explosions, enemies) {
    let kills = 0;
    for (const ex of explosions) {
        const px = ex.tx * TILE + TILE / 2;
        const py = ex.ty * TILE + TILE / 2;
        for (const e of enemies) {
            if (e.dead) continue;
            if (distPx(e.px, e.py, px, py) < TILE * 0.9) { e.dead = true; kills++; }
        }
    }
    return kills;
}

export function collectPowerup(player, powerups) {
    for (const p of powerups) {
        if (p.collected) continue;
        const px = p.tx * TILE + TILE / 2;
        const py = p.ty * TILE + TILE / 2;
        if (distPx(player.x, player.y, px, py) < TILE * 0.8) {
            p.collected = true;
            applyPowerup(player, p.type);
            Audio.playCollect();
        }
    }
}

function applyPowerup(player, type) {
    switch (type) {
        case 'bomb_range': player.bombRange = Math.min(player.bombRange + 1, 6); break;
        case 'extra_bomb': player.maxBombs = Math.min(player.maxBombs + 1, 6); break;
        case 'speed_boost': player.speedBoost = true; player.speedBoostTimer = 10; break;
        case 'shield': player.shield = true; player.shieldTimer = 8; break;
    }
}

export function killPlayer(player) {
    player.alive = false;
    player.deathTimer = 0;
    player.deathParticles = [];
    for (let i = 0; i < 20; i++) {
        const angle = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.3;
        const speed = 80 + Math.random() * 120;
        player.deathParticles.push({
            x: player.x, y: player.y,
            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            size: 2 + Math.random() * 3, life: 0.8 + Math.random() * 0.6
        });
    }
    Audio.playDeath();
}

export function respawnPlayer(player) {
    player.x = 1.5 * TILE;
    player.y = 1.5 * TILE;
    player.alive = true;
    player.deathTimer = 0;
    player.deathParticles = [];
    player.isDashing = false;
    player.dashTimer = 0;
    player.dashCooldown = 0;
    player.dashTrail = [];
    player.activeBombs = 0;
    stepAccumulator = 0;
}

export function updateEnemies(enemies, player, walls, bombs, dt) {
    let anyDetecting = false;
    let closestDist = Infinity;
    let alerterX = -1, alerterY = -1;
    let someoneSpottedPlayer = false;

    for (const e of enemies) {
        if (e.dead) continue;
        if (e.alertCooldown > 0) e.alertCooldown -= dt;

        const seesPlayer = player.alive && !player.isDashing &&
            pointInCone(walls, e.px, e.py, e.angle, e.coneAngle, e.coneLen, player.x, player.y);

        if (seesPlayer) {
            anyDetecting = true;
            someoneSpottedPlayer = true;
            alerterX = player.x;
            alerterY = player.y;
            e.state = 'chase';
            e.chaseTimer = CHASE_MEMORY;
            e.lastKnownX = player.x;
            e.lastKnownY = player.y;
            recalcChasePath(e, player.x, player.y, walls);
        }

        if (!seesPlayer && player.alive && e.state === 'patrol') {
            const hearRange = (player.isDashing ? HEARING_DASH_RANGE : HEARING_RANGE) * e.hearingMult;
            const dToPlayer = distPx(e.px, e.py, player.x, player.y);
            if (playerIsMoving && dToPlayer < hearRange) {
                e.state = 'investigate';
                e.investigateX = player.x + (Math.random() - 0.5) * TILE * 3;
                e.investigateY = player.y + (Math.random() - 0.5) * TILE * 3;
                e.searchTimer = SEARCH_DURATION;
                recalcChasePath(e, e.investigateX, e.investigateY, walls);
            }
        }

        const enemyDist = distPx(e.px, e.py, player.x, player.y);
        if (enemyDist < closestDist) closestDist = enemyDist;

        switch (e.state) {
            case 'chase': updateChase(e, player, walls, dt); break;
            case 'investigate': updateInvestigate(e, walls, dt); break;
            case 'search': updateSearch(e, walls, dt); break;
            default: updatePatrol(e, walls, dt); break;
        }

        if (e.variant === 'bomber') updateBomberBehavior(e, bombs, walls, dt);
    }

    if (someoneSpottedPlayer) {
        for (const e of enemies) {
            if (e.dead || e.state === 'chase') continue;
            if (e.alertCooldown > 0) continue;
            const dToAlert = distPx(e.px, e.py, alerterX, alerterY);
            if (dToAlert < ALERT_PROPAGATION_RANGE) {
                e.state = 'investigate';
                e.investigateX = alerterX + (Math.random() - 0.5) * TILE * 2;
                e.investigateY = alerterY + (Math.random() - 0.5) * TILE * 2;
                e.searchTimer = SEARCH_DURATION;
                e.alertCooldown = 5;
                recalcChasePath(e, e.investigateX, e.investigateY, walls);
            }
        }
    }

    const maxHearingDist = 200;
    const proximity = closestDist < maxHearingDist ? 1 - (closestDist / maxHearingDist) : 0;
    Audio.updateHeartbeat(proximity);

    return anyDetecting;
}

function recalcChasePath(e, targetPx, targetPy, walls) {
    const eTX = Math.floor(e.px / TILE);
    const eTY = Math.floor(e.py / TILE);
    const tTX = Math.max(0, Math.min(COLS - 1, Math.floor(targetPx / TILE)));
    const tTY = Math.max(0, Math.min(ROWS - 1, Math.floor(targetPy / TILE)));
    e.chasePath = findPath(walls, eTX, eTY, tTX, tTY);
    e.chasePathIdx = e.chasePath && e.chasePath.length > 1 ? 1 : 0;
}

function moveAlongPath(e, path, pathIdx, speed, walls, dt) {
    if (!path || pathIdx >= path.length) return pathIdx;

    const node = path[pathIdx];
    const tx = node.x * TILE + TILE / 2;
    const ty = node.y * TILE + TILE / 2;
    const dx = tx - e.px;
    const dy = ty - e.py;
    const d = Math.sqrt(dx * dx + dy * dy);

    if (d < 3) return pathIdx + 1;

    const ndx = dx / d;
    const ndy = dy / d;

    e.angle = Math.atan2(ndy, ndx);

    const step = Math.min(speed * dt, d);
    const nextPx = e.px + ndx * step;
    const nextPy = e.py + ndy * step;

    if (!isWall(walls, nextPx, nextPy)) {
        e.px = nextPx;
        e.py = nextPy;
    } else {
        return path.length;
    }

    return pathIdx;
}

function getAdjacentFloor(walls, tx, ty) {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    const shuffled = dirs.sort(() => Math.random() - 0.5);
    for (const [dx, dy] of shuffled) {
        const nx = tx + dx;
        const ny = ty + dy;
        if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS && isPassable(walls, nx, ny)) {
            return { x: nx, y: ny };
        }
    }
    return null;
}

function updatePatrol(e, walls, dt) {
    e.patrolRecalcTimer -= dt;

    if (!e.patrolPath || e.patrolIdx >= e.patrolPath.length || e.patrolRecalcTimer <= 0) {
        const currentTX = Math.floor(e.px / TILE);
        const currentTY = Math.floor(e.py / TILE);
        let targetCell = null;

        for (let attempt = 0; attempt < 40; attempt++) {
            const tx = 1 + Math.floor(Math.random() * (COLS - 2));
            const ty = 1 + Math.floor(Math.random() * (ROWS - 2));
            const minDist = attempt < 20 ? 4 : 2;
            if (isPassable(walls, tx, ty) && Math.abs(tx - currentTX) + Math.abs(ty - currentTY) > minDist) {
                targetCell = { x: tx, y: ty };
                break;
            }
        }

        if (!targetCell) {
            targetCell = getAdjacentFloor(walls, currentTX, currentTY);
        }

        if (targetCell) {
            const path = findPath(walls, currentTX, currentTY, targetCell.x, targetCell.y);
            if (path && path.length > 1) {
                e.patrolPath = path;
                e.patrolIdx = 1;
                e.patrolRecalcTimer = 4 + Math.random() * 4;
                e.patrolStuckTimer = 0;
            } else {
                e.patrolRecalcTimer = 0.5;
                e.patrolStuckTimer += 0.5;
                if (e.patrolStuckTimer > 2) {
                    const adj = getAdjacentFloor(walls, currentTX, currentTY);
                    if (adj) {
                        e.px = adj.x * TILE + TILE / 2;
                        e.py = adj.y * TILE + TILE / 2;
                    }
                    e.patrolStuckTimer = 0;
                }
            }
        } else {
            e.patrolRecalcTimer = 0.3;
            e.angle += dt * 3;
        }
        return;
    }

    e.patrolIdx = moveAlongPath(e, e.patrolPath, e.patrolIdx, e.speed, walls, dt);
}

function updateChase(e, player, walls, dt) {
    e.chaseTimer -= dt;

    if (player.alive && !player.isDashing) {
        const eTX = Math.floor(e.px / TILE);
        const eTY = Math.floor(e.py / TILE);
        const pTX = Math.floor(player.x / TILE);
        const pTY = Math.floor(player.y / TILE);
        const chaseTX = e.chasePath && e.chasePathIdx < e.chasePath.length
            ? e.chasePath[e.chasePath.length - 1].x : -1;
        const chaseTY = e.chasePath && e.chasePathIdx < e.chasePath.length
            ? e.chasePath[e.chasePath.length - 1].y : -1;

        if (pTX !== chaseTX || pTY !== chaseTY) {
            e.lastKnownX = player.x;
            e.lastKnownY = player.y;
            recalcChasePath(e, player.x, player.y, walls);
        }
    }

    const chaseSpeed = e.speed * CHASE_SPEED_MULT;
    e.chasePathIdx = moveAlongPath(e, e.chasePath, e.chasePathIdx, chaseSpeed, walls, dt);

    if (!e.chasePath || e.chasePathIdx >= e.chasePath.length) {
        if (e.chaseTimer > 0) {
            e.state = 'search';
            e.searchTimer = SEARCH_DURATION;
        }
    }

    if (e.chaseTimer <= 0) {
        e.state = 'search';
        e.searchTimer = SEARCH_DURATION;
    }
}

function updateInvestigate(e, walls, dt) {
    e.searchTimer -= dt;

    e.chasePathIdx = moveAlongPath(e, e.chasePath, e.chasePathIdx, e.speed * 1.2, walls, dt);

    if (!e.chasePath || e.chasePathIdx >= e.chasePath.length || e.searchTimer <= 0) {
        e.state = 'search';
        e.searchTimer = 2.0;
    }
}

function updateSearch(e, walls, dt) {
    e.searchTimer -= dt;
    e.angle += dt * 3.5;
    if (e.searchTimer <= 0) {
        e.state = 'patrol';
        e.patrolRecalcTimer = 0;
        e.patrolPath = null;
    }
}

function updateBomberBehavior(e, bombs, walls, dt) {
    e.bomberTimer -= dt;
    if (e.bomberTimer <= 0) {
        e.bomberTimer = 4 + Math.random() * 5;
        const tx = Math.floor(e.px / TILE);
        const ty = Math.floor(e.py / TILE);
        if (!bombs.some(b => b.tx === tx && b.ty === ty && !b.exploded) && isPassable(walls, tx, ty)) {
            bombs.push(createBomb(tx, ty, 2, true));
        }
    }
}

export function checkShardCollection(player, shards, level) {
    let collected = 0, scoreGained = 0;
    for (const s of shards) {
        if (s.collected) continue;
        const sx = s.x * TILE + TILE / 2;
        const sy = s.y * TILE + TILE / 2;
        if (distPx(player.x, player.y, sx, sy) < TILE * 0.8) {
            s.collected = true;
            collected++;
            scoreGained += s.points + level * 25;
            Audio.playCollect();
        }
    }
    return { collected, scoreGained };
}

export function checkExit(player, exitTile, collectedShards, totalShards) {
    if (collectedShards < totalShards) return false;
    const ex = exitTile.x * TILE + TILE / 2;
    const ey = exitTile.y * TILE + TILE / 2;
    return distPx(player.x, player.y, ex, ey) < TILE;
}

export function getDashCooldownPercent(player) {
    if (player.dashCooldown <= 0) return 1;
    return 1 - (player.dashCooldown / DASH_COOLDOWN);
}

export function getPowerupLabel(player) {
    const parts = [];
    if (player.speedBoost) parts.push('SPD:' + Math.ceil(player.speedBoostTimer));
    if (player.shield) parts.push('SHD:' + Math.ceil(player.shieldTimer));
    if (parts.length === 0) return '\u2014';
    return parts.join(' ');
}

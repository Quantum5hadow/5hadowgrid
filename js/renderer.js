import { TILE, COLS, ROWS, WALL_SOLID, WALL_BREAKABLE, FLOOR, castRay } from './map.js';

const W = 700;
const H = 500;

const COL = {
    bg: '#020806',
    wall: '#0a1a0f',
    wallBorder: 'rgba(0,255,100,0.08)',
    breakable: '#1a1a08',
    breakBorder: 'rgba(255,200,50,0.15)',
    floor: '#030f06',
    player: '#00ff64',
    enemy: '#ff2244',
    shard: '#ffcc00',
    exit: '#00aaff'
};

export function drawFrame(ctx, walls, player, enemies, shards, exitTile, collectedShards, totalShards, detected, bombs, explosions, powerups) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, W, H);

    drawFloor(ctx, walls);
    drawWalls(ctx, walls);
    drawPowerups(ctx, powerups);
    drawEnemyCones(ctx, enemies, walls, detected);
    drawShards(ctx, shards);
    drawExit(ctx, exitTile, collectedShards, totalShards);
    drawBombs(ctx, bombs);
    drawExplosions(ctx, explosions);
    drawEnemies(ctx, enemies, detected);

    if (player.alive) {
        drawDashTrail(ctx, player);
        drawPlayer(ctx, player, detected);
    } else {
        drawDeathParticles(ctx, player);
    }

    drawScanlines(ctx);

    if (detected && player.alive) {
        drawDetectionFlash(ctx);
    }
}

function drawFloor(ctx, walls) {
    ctx.fillStyle = COL.floor;
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (walls[row][col] === FLOOR) {
                ctx.fillRect(col * TILE, row * TILE, TILE, TILE);
            }
        }
    }
}

function drawWalls(ctx, walls) {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const cell = walls[row][col];
            if (cell === WALL_SOLID) {
                ctx.fillStyle = COL.wall;
                ctx.fillRect(col * TILE, row * TILE, TILE, TILE);
                ctx.strokeStyle = COL.wallBorder;
                ctx.lineWidth = 0.5;
                ctx.strokeRect(col * TILE + 0.5, row * TILE + 0.5, TILE - 1, TILE - 1);
            } else if (cell === WALL_BREAKABLE) {
                ctx.fillStyle = COL.breakable;
                ctx.fillRect(col * TILE, row * TILE, TILE, TILE);
                ctx.strokeStyle = COL.breakBorder;
                ctx.lineWidth = 1;
                ctx.strokeRect(col * TILE + 1, row * TILE + 1, TILE - 2, TILE - 2);
                ctx.strokeStyle = 'rgba(255,200,50,0.06)';
                ctx.beginPath();
                ctx.moveTo(col * TILE + 2, row * TILE + TILE / 2);
                ctx.lineTo(col * TILE + TILE - 2, row * TILE + TILE / 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(col * TILE + TILE / 2, row * TILE + 2);
                ctx.lineTo(col * TILE + TILE / 2, row * TILE + TILE - 2);
                ctx.stroke();
            }
        }
    }
}

function drawEnemyCones(ctx, enemies, walls, detected) {
    const rays = 40;
    for (const e of enemies) {
        if (e.dead) continue;
        const isChasing = e.state === 'chase';
        const isAlert = isChasing || e.state === 'search' || detected;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(e.px, e.py);

        for (let i = 0; i <= rays; i++) {
            const a = (e.angle - e.coneAngle) + (e.coneAngle * 2) * (i / rays);
            const len = castRay(walls, e.px, e.py, a, e.coneLen);
            ctx.lineTo(e.px + Math.cos(a) * len, e.py + Math.sin(a) * len);
        }
        ctx.closePath();

        const coneColor = e.variant === 'hunter' ? 'rgba(255,120,0,' : e.variant === 'bomber' ? 'rgba(200,50,255,' : 'rgba(255,34,68,';
        ctx.fillStyle = coneColor + (isChasing ? '0.24)' : isAlert ? '0.18)' : '0.09)');
        ctx.fill();

        const leftAngle = e.angle - e.coneAngle;
        const rightAngle = e.angle + e.coneAngle;
        const leftLen = castRay(walls, e.px, e.py, leftAngle, e.coneLen);
        const rightLen = castRay(walls, e.px, e.py, rightAngle, e.coneLen);

        ctx.strokeStyle = coneColor + (isChasing ? '0.7)' : isAlert ? '0.5)' : '0.2)');
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(e.px, e.py);
        ctx.lineTo(e.px + Math.cos(leftAngle) * leftLen, e.py + Math.sin(leftAngle) * leftLen);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(e.px, e.py);
        ctx.lineTo(e.px + Math.cos(rightAngle) * rightLen, e.py + Math.sin(rightAngle) * rightLen);
        ctx.stroke();

        ctx.restore();
    }
}

function drawEnemies(ctx, enemies, detected) {
    for (const e of enemies) {
        if (e.dead) continue;
        const isChasing = e.state === 'chase';
        const isAlert = isChasing || e.state === 'search' || detected;

        const variantColor = e.variant === 'hunter' ? '#ff8800' : e.variant === 'bomber' ? '#cc44ff' : COL.enemy;
        const glowAlpha = isChasing ? 0.6 : isAlert ? 0.5 : 0.25;
        const glowColor = e.variant === 'hunter'
            ? `rgba(255,136,0,${glowAlpha})`
            : e.variant === 'bomber'
                ? `rgba(204,68,255,${glowAlpha})`
                : `rgba(255,34,68,${glowAlpha})`;

        const g = ctx.createRadialGradient(e.px, e.py, 0, e.px, e.py, 16);
        g.addColorStop(0, glowColor);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(e.px, e.py, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(e.px, e.py);
        ctx.rotate(e.angle);

        if (isChasing) {
            const t = performance.now() / 100;
            const pulseScale = 1 + 0.15 * Math.sin(t);
            ctx.scale(pulseScale, pulseScale);
        }

        ctx.fillStyle = variantColor;
        ctx.strokeStyle = isChasing ? '#ffaaaa' : isAlert ? '#ff6688' : variantColor;
        ctx.lineWidth = isChasing ? 2 : 1.5;

        if (e.variant === 'hunter') {
            ctx.beginPath();
            ctx.moveTo(8, 0);
            ctx.lineTo(2, 5);
            ctx.lineTo(-6, 3);
            ctx.lineTo(-6, -3);
            ctx.lineTo(2, -5);
            ctx.closePath();
        } else if (e.variant === 'bomber') {
            ctx.beginPath();
            ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        } else {
            ctx.beginPath();
            ctx.moveTo(7, 0);
            ctx.lineTo(0, 4);
            ctx.lineTo(-5, 0);
            ctx.lineTo(0, -4);
            ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(e.variant === 'bomber' ? 3 : 5, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

function drawShards(ctx, shards) {
    const t = performance.now() / 1000;
    for (const s of shards) {
        if (s.collected) continue;
        const sx = s.x * TILE + TILE / 2;
        const sy = s.y * TILE + TILE / 2;
        const pulse = 0.7 + 0.3 * Math.sin(s.pulse + t * 3);

        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 14);
        g.addColorStop(0, `${s.glowColor}${0.5 * pulse})`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(sx, sy);

        switch (s.ctype) {
            case 'diamond': drawDiamondIcon(ctx, t, s); break;
            case 'power_cell': drawPowerCellIcon(ctx, t, s); break;
            case 'skull': drawSkullIcon(ctx, t, s); break;
            case 'star': drawStarIcon(ctx, t, s); break;
            default: drawShardIcon(ctx, t, s); break;
        }

        ctx.restore();
    }
}

function drawShardIcon(ctx, t, s) {
    ctx.rotate(t * 1.5 + s.pulse);
    ctx.fillStyle = s.color;
    ctx.strokeStyle = s.color + 'cc';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
}

function drawDiamondIcon(ctx, t, s) {
    const bob = Math.sin(t * 2 + s.pulse) * 1.5;
    ctx.translate(0, bob);
    ctx.fillStyle = s.color;
    ctx.strokeStyle = '#88ffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, -2);
    ctx.lineTo(3, -2);
    ctx.lineTo(0, 7);
    ctx.lineTo(-3, -2);
    ctx.lineTo(-5, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,255,255,0.4)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(-3, -2);
    ctx.lineTo(0, -7);
    ctx.lineTo(3, -2);
    ctx.stroke();
}

function drawPowerCellIcon(ctx, t, s) {
    ctx.rotate(t * 0.8);
    ctx.fillStyle = s.color;
    ctx.strokeStyle = '#ffaa44';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6 - Math.PI / 6;
        const r = 6;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(-2, 2);
    ctx.lineTo(0, -3);
    ctx.lineTo(2, 2);
    ctx.closePath();
    ctx.fill();
}

function drawSkullIcon(ctx, t, s) {
    const bob = Math.sin(t * 1.5 + s.pulse) * 1;
    ctx.translate(0, bob);
    ctx.fillStyle = s.color;
    ctx.strokeStyle = '#dd88ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -1, 5, Math.PI, 0);
    ctx.lineTo(4, 3);
    ctx.lineTo(2, 5);
    ctx.lineTo(1, 3);
    ctx.lineTo(0, 5);
    ctx.lineTo(-1, 3);
    ctx.lineTo(-2, 5);
    ctx.lineTo(-4, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(-2, -1, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, -1, 1.3, 0, Math.PI * 2);
    ctx.fill();
}

function drawStarIcon(ctx, t, s) {
    ctx.rotate(t * 2 + s.pulse);
    ctx.fillStyle = s.color;
    ctx.strokeStyle = '#ff88aa';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10 - Math.PI / 2;
        const r = i % 2 === 0 ? 7 : 3;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
    ctx.fill();
}

function drawBombs(ctx, bombs) {
    const t = performance.now() / 1000;
    for (const b of bombs) {
        if (b.exploded) continue;
        const bx = b.tx * TILE + TILE / 2;
        const by = b.ty * TILE + TILE / 2;

        const urgency = Math.max(0, 1 - b.fuse / 2);
        const flashRate = 4 + urgency * 16;
        const flash = 0.5 + 0.5 * Math.sin(t * flashRate);

        const bombColor = b.isEnemy ? `rgba(200,50,255,${0.3 + flash * 0.3})` : `rgba(255,100,0,${0.3 + flash * 0.3})`;
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, 14);
        g.addColorStop(0, bombColor);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = b.isEnemy ? '#8822cc' : '#444';
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = b.isEnemy ? '#cc66ff' : '#ff6600';
        ctx.lineWidth = 1.5 + flash;
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ff4400';
        ctx.beginPath();
        ctx.arc(bx - 1, by - 5, 1.5 + flash, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawExplosions(ctx, explosions) {
    for (const ex of explosions) {
        const px = ex.tx * TILE;
        const py = ex.ty * TILE;
        const progress = 1 - ex.timer / 0.4;
        const alpha = Math.max(0, 1 - progress);

        ctx.fillStyle = `rgba(255,140,0,${alpha * 0.8})`;
        ctx.fillRect(px, py, TILE, TILE);

        ctx.fillStyle = `rgba(255,255,100,${alpha * 0.5})`;
        ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);

        ctx.fillStyle = `rgba(255,255,255,${alpha * 0.3})`;
        ctx.fillRect(px + 6, py + 6, TILE - 12, TILE - 12);
    }
}

function drawPowerups(ctx, powerups) {
    const t = performance.now() / 1000;
    for (const p of powerups) {
        if (p.collected) continue;
        const px = p.tx * TILE + TILE / 2;
        const py = p.ty * TILE + TILE / 2;
        const bob = Math.sin(t * 3 + p.pulse) * 2;

        let color, icon;
        switch (p.type) {
            case 'bomb_range':
                color = '#ff6600';
                icon = 'R';
                break;
            case 'extra_bomb':
                color = '#ffcc00';
                icon = 'B';
                break;
            case 'speed_boost':
                color = '#00ff88';
                icon = 'S';
                break;
            case 'shield':
                color = '#4488ff';
                icon = '\u25C6';
                break;
            default:
                color = '#fff';
                icon = '?';
        }

        const g = ctx.createRadialGradient(px, py, 0, px, py, 12);
        g.addColorStop(0, color + '66');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py + bob, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = color;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py + bob, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#000';
        ctx.font = 'bold 8px Share Tech Mono';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, px, py + bob + 1);
    }
}

function drawExit(ctx, exitTile, collectedShards, totalShards) {
    if (!exitTile) return;

    const ex = exitTile.x * TILE + TILE / 2;
    const ey = exitTile.y * TILE + TILE / 2;

    if (collectedShards < totalShards) {
        ctx.strokeStyle = 'rgba(0,170,255,0.15)';
        ctx.lineWidth = 1;
        ctx.strokeRect(exitTile.x * TILE + 2, exitTile.y * TILE + 2, TILE - 4, TILE - 4);
        return;
    }

    const t = performance.now() / 1000;
    const pulse = 0.6 + 0.4 * Math.sin(t * 4);

    const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, 16);
    g.addColorStop(0, `rgba(0,170,255,${0.5 * pulse})`);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ex, ey, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(0,170,255,${pulse})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(exitTile.x * TILE + 2, exitTile.y * TILE + 2, TILE - 4, TILE - 4);

    ctx.fillStyle = `rgba(0,170,255,${0.8 * pulse})`;
    ctx.font = 'bold 10px Share Tech Mono';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', ex, ey + 3);
}

function drawDashTrail(ctx, player) {
    for (const trail of player.dashTrail) {
        ctx.fillStyle = `rgba(0,255,100,${trail.alpha * 0.3})`;
        ctx.beginPath();
        ctx.arc(trail.x, trail.y, player.r, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawPlayer(ctx, player, detected) {
    if (player.shield) {
        const t = performance.now() / 1000;
        const shieldPulse = 0.4 + 0.3 * Math.sin(t * 4);
        ctx.strokeStyle = `rgba(68,136,255,${shieldPulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.r + 4, 0, Math.PI * 2);
        ctx.stroke();
    }

    const glow = ctx.createRadialGradient(player.x, player.y, 0, player.x, player.y, 14);
    glow.addColorStop(0, player.isDashing ? 'rgba(0,255,100,0.6)' : player.speedBoost ? 'rgba(0,255,136,0.5)' : 'rgba(0,255,100,0.35)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = player.isDashing ? '#88ffbb' : player.speedBoost ? '#66ffaa' : COL.player;
    ctx.strokeStyle = 'rgba(0,255,100,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(player.x, player.y, 2, 0, Math.PI * 2);
    ctx.fill();
}

function drawDeathParticles(ctx, player) {
    for (const p of player.deathParticles) {
        if (p.life <= 0) continue;
        const alpha = Math.max(0, p.life / 1.4);
        ctx.fillStyle = `rgba(0,255,100,${alpha})`;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
}

function drawDetectionFlash(ctx) {
    const t = performance.now() / 1000;
    const alpha = 0.12 + 0.12 * Math.sin(t * 20);
    ctx.fillStyle = `rgba(255,34,68,${alpha})`;
    ctx.fillRect(0, 0, W, H);
}

function drawScanlines(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.03)';
    for (let y = 0; y < H; y += 2) {
        ctx.fillRect(0, y, W, 1);
    }
}

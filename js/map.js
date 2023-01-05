const TILE = 20;
const COLS = 35;
const ROWS = 25;
const WALL_SOLID = 1;
const WALL_BREAKABLE = 2;
const FLOOR = 0;

function carve(grid, x, y) {
    const dirs = [[0, -2], [0, 2], [-2, 0], [2, 0]].sort(() => Math.random() - 0.5);
    for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx > 0 && nx < COLS - 1 && ny > 0 && ny < ROWS - 1 && grid[ny][nx] !== FLOOR) {
            grid[y + dy / 2][x + dx / 2] = FLOOR;
            grid[ny][nx] = FLOOR;
            carve(grid, nx, ny);
        }
    }
}

function generateMaze(level) {
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(WALL_SOLID));
    grid[1][1] = FLOOR;
    carve(grid, 1, 1);

    const extra = 20 + level * 4;
    for (let i = 0; i < extra; i++) {
        const x = 1 + Math.floor(Math.random() * (COLS - 2));
        const y = 1 + Math.floor(Math.random() * (ROWS - 2));
        grid[y][x] = FLOOR;
    }

    const breakableCount = 15 + level * 5;
    for (let i = 0; i < breakableCount; i++) {
        const x = 1 + Math.floor(Math.random() * (COLS - 2));
        const y = 1 + Math.floor(Math.random() * (ROWS - 2));
        if (grid[y][x] === WALL_SOLID) {
            let adjacentFloor = false;
            if (x > 0 && grid[y][x - 1] === FLOOR) adjacentFloor = true;
            if (x < COLS - 1 && grid[y][x + 1] === FLOOR) adjacentFloor = true;
            if (y > 0 && grid[y - 1][x] === FLOOR) adjacentFloor = true;
            if (y < ROWS - 1 && grid[y + 1][x] === FLOOR) adjacentFloor = true;
            if (adjacentFloor) {
                grid[y][x] = WALL_BREAKABLE;
            }
        }
    }

    grid[1][1] = FLOOR;
    grid[1][2] = FLOOR;
    grid[2][1] = FLOOR;

    return grid;
}

export function freeCell(grid) {
    let attempts = 0;
    while (attempts < 5000) {
        const x = 1 + Math.floor(Math.random() * (COLS - 2));
        const y = 1 + Math.floor(Math.random() * (ROWS - 2));
        if (grid[y][x] === FLOOR) return { x, y };
        attempts++;
    }
    return { x: 1, y: 1 };
}

export function dist(a, b) {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export function distPx(ax, ay, bx, by) {
    return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
}

function bfsReachable(grid, startX, startY) {
    const visited = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    const queue = [{ x: startX, y: startY }];
    visited[startY][startX] = true;
    const reachable = new Set();
    reachable.add(`${startX},${startY}`);

    while (queue.length > 0) {
        const { x, y } = queue.shift();
        const neighbors = [
            { x: x + 1, y },
            { x: x - 1, y },
            { x, y: y + 1 },
            { x, y: y - 1 }
        ];
        for (const n of neighbors) {
            if (n.x >= 0 && n.x < COLS && n.y >= 0 && n.y < ROWS && !visited[n.y][n.x] && grid[n.y][n.x] !== WALL_SOLID) {
                visited[n.y][n.x] = true;
                queue.push(n);
                reachable.add(`${n.x},${n.y}`);
            }
        }
    }
    return reachable;
}

export function findPath(grid, startX, startY, goalX, goalY) {
    if (startX === goalX && startY === goalY) return [{ x: startX, y: startY }];
    const openSet = [{ x: startX, y: startY, g: 0, f: 0, parent: null }];
    const closedSet = new Set();
    const heuristic = (x, y) => Math.abs(x - goalX) + Math.abs(y - goalY);
    openSet[0].f = heuristic(startX, startY);
    let iterations = 0;

    while (openSet.length > 0 && iterations < 2000) {
        iterations++;
        let bestIdx = 0;
        for (let i = 1; i < openSet.length; i++) {
            if (openSet[i].f < openSet[bestIdx].f) bestIdx = i;
        }
        const current = openSet.splice(bestIdx, 1)[0];
        const key = `${current.x},${current.y}`;

        if (current.x === goalX && current.y === goalY) {
            const path = [];
            let node = current;
            while (node) {
                path.unshift({ x: node.x, y: node.y });
                node = node.parent;
            }
            return path;
        }

        closedSet.add(key);

        const neighbors = [
            { x: current.x + 1, y: current.y },
            { x: current.x - 1, y: current.y },
            { x: current.x, y: current.y + 1 },
            { x: current.x, y: current.y - 1 }
        ];

        for (const n of neighbors) {
            const nKey = `${n.x},${n.y}`;
            if (closedSet.has(nKey)) continue;
            if (n.x < 0 || n.x >= COLS || n.y < 0 || n.y >= ROWS) continue;
            if (grid[n.y][n.x] === WALL_SOLID) continue;

            const g = current.g + 1;
            const existing = openSet.find(o => o.x === n.x && o.y === n.y);
            if (existing) {
                if (g < existing.g) {
                    existing.g = g;
                    existing.f = g + heuristic(n.x, n.y);
                    existing.parent = current;
                }
            } else {
                openSet.push({ x: n.x, y: n.y, g, f: g + heuristic(n.x, n.y), parent: current });
            }
        }
    }
    return null;
}

export function generateLevel(level) {
    let grid, exitTile, shardPositions, enemyPositions;
    let valid = false;

    while (!valid) {
        grid = generateMaze(level);
        const reachable = bfsReachable(grid, 1, 1);

        exitTile = null;
        for (let attempt = 0; attempt < 300; attempt++) {
            const cell = freeCell(grid);
            if (dist(cell, { x: 1, y: 1 }) >= 12 && reachable.has(`${cell.x},${cell.y}`)) {
                exitTile = cell;
                break;
            }
        }
        if (!exitTile) continue;

        const shardCount = 3 + Math.floor(level * 1.5);
        shardPositions = [];
        let shardValid = true;
        for (let i = 0; i < shardCount; i++) {
            let found = false;
            for (let attempt = 0; attempt < 100; attempt++) {
                const cell = freeCell(grid);
                if (
                    dist(cell, { x: 1, y: 1 }) >= 3 &&
                    shardPositions.every(s => dist(s, cell) >= 2) &&
                    reachable.has(`${cell.x},${cell.y}`)
                ) {
                    shardPositions.push(cell);
                    found = true;
                    break;
                }
            }
            if (!found) { shardValid = false; break; }
        }
        if (!shardValid) continue;

        const enemyCount = 2 + Math.floor(level * 1.2);
        enemyPositions = [];
        let enemyValid = true;
        for (let i = 0; i < enemyCount; i++) {
            let found = false;
            for (let attempt = 0; attempt < 100; attempt++) {
                const cell = freeCell(grid);
                if (
                    dist(cell, { x: 1, y: 1 }) >= 5 &&
                    enemyPositions.every(e => dist(e, cell) >= 3) &&
                    reachable.has(`${cell.x},${cell.y}`)
                ) {
                    enemyPositions.push(cell);
                    found = true;
                    break;
                }
            }
            if (!found) { enemyValid = false; break; }
        }
        if (!enemyValid) continue;

        valid = true;
    }

    return { walls: grid, exitTile, shardPositions, enemyPositions };
}

export function explodeWall(grid, x, y) {
    if (x >= 0 && x < COLS && y >= 0 && y < ROWS && grid[y][x] === WALL_BREAKABLE) {
        grid[y][x] = FLOOR;
        return true;
    }
    return false;
}

export function isWall(walls, px, py) {
    const cx = Math.floor(px / TILE);
    const cy = Math.floor(py / TILE);
    if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) return true;
    return walls[cy][cx] !== FLOOR;
}

export function isPassable(walls, tx, ty) {
    if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return false;
    return walls[ty][tx] === FLOOR;
}

export function castRay(walls, ox, oy, angle, maxLen) {
    const step = 4;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    for (let d = 0; d < maxLen; d += step) {
        const x = ox + dx * d;
        const y = oy + dy * d;
        if (isWall(walls, x, y)) return d;
    }
    return maxLen;
}

export function pointInCone(walls, ex, ey, eangle, coneAngle, coneLen, px, py) {
    const dx = px - ex;
    const dy = py - ey;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > coneLen) return false;
    const angleToTarget = Math.atan2(dy, dx);
    let diff = angleToTarget - eangle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > coneAngle) return false;
    const wallDist = castRay(walls, ex, ey, angleToTarget, d);
    return wallDist >= d - 4;
}

export { TILE, COLS, ROWS, WALL_SOLID, WALL_BREAKABLE, FLOOR };

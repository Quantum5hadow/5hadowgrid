import { generateLevel, TILE } from './map.js';
import {
    createPlayer, createEnemy, createShard,
    updatePlayer, updateEnemies, checkShardCollection, checkExit,
    killPlayer, respawnPlayer, getDashCooldownPercent, getPowerupLabel,
    tryPlaceBomb, updateBombs, collectPowerup
} from './entities.js';
import { drawFrame } from './renderer.js';
import * as Screens from './screens.js';
import * as Audio from './audio.js';
import * as Input from './input.js';

let state = 'menu';
let level = 1;
let score = 0;
let lives = 3;
let bestLevel = 0;

let walls, player, enemies, shards, exitTile;
let totalShards = 0;
let collectedShards = 0;
let detected = false;
let detectedTimer = 0;
let detectionCount = 0;
let dyingTimer = 0;
let breakdownTimer = 0;
let levelElapsed = 0;
let enemiesKilled = 0;
let bombs = [];
let explosions = [];
let powerups = [];

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let lastTime = 0;

export function init() {
    Screens.init(onDeploy, onRetry, onMenu, onNextLevel);
    Screens.showMenu(bestLevel);
    requestAnimationFrame(frame);
}

function frame(ts) {
    const dt = Math.min((ts - lastTime) / 1000, 0.05);
    lastTime = ts;

    switch (state) {
        case 'playing':
            updatePlaying(dt);
            break;
        case 'dying':
            updateDying(dt);
            break;
        case 'breakdown':
            updateBreakdown(dt);
            break;
    }

    if (state === 'playing' || state === 'dying') {
        drawFrame(ctx, walls, player, enemies, shards, exitTile, collectedShards, totalShards, detected, bombs, explosions, powerups);
    }

    requestAnimationFrame(frame);
}

function onDeploy() {
    Audio.init();
    level = 1;
    score = 0;
    lives = 3;
    detectionCount = 0;
    enemiesKilled = 0;
    startLevel();
}

function onRetry() {
    level = 1;
    score = 0;
    lives = 3;
    detectionCount = 0;
    enemiesKilled = 0;
    startLevel();
}

function onMenu() {
    state = 'menu';
    Screens.showMenu(bestLevel);
}

function onNextLevel() {
    level++;
    startLevel();
}

function startLevel() {
    state = 'playing';
    detected = false;
    detectedTimer = 0;
    levelElapsed = 0;

    const levelData = generateLevel(level);
    walls = levelData.walls;
    exitTile = levelData.exitTile;

    player = createPlayer();

    totalShards = levelData.shardPositions.length;
    collectedShards = 0;
    shards = levelData.shardPositions.map((pos, idx) => createShard(pos, idx));

    enemies = levelData.enemyPositions.map((pos, idx) => {
        return createEnemy(pos, level, idx);
    });

    bombs = [];
    explosions = [];
    powerups = [];

    Screens.hideAll();
    Screens.updateHud(level, score, collectedShards, totalShards, lives, player.maxBombs - player.activeBombs, getPowerupLabel(player));
    Screens.updateDash(getDashCooldownPercent(player));
    Screens.setAlertBar(false);
}

function updatePlaying(dt) {
    updatePlayer(player, walls, dt);

    if (Input.wasPressed('e') || Input.wasPressed('E')) {
        const newBomb = tryPlaceBomb(player, bombs);
        if (newBomb) {
            bombs.push(newBomb);
        }
    }

    const bombResult = updateBombs(bombs, explosions, walls, enemies, player, powerups, dt);
    enemiesKilled += bombResult.killedEnemies;

    if (bombResult.playerHit && player.alive && !player.shield) {
        lives--;
        if (lives <= 0) {
            startDying(true);
            return;
        } else {
            startDying(false);
            return;
        }
    }

    collectPowerup(player, powerups);

    const shardResult = checkShardCollection(player, shards, level);
    if (shardResult.collected > 0) {
        collectedShards += shardResult.collected;
        score += shardResult.scoreGained;
    }

    levelElapsed += dt;

    const anyDetecting = updateEnemies(enemies, player, walls, bombs, dt);
    detected = anyDetecting;

    if (detected) {
        if (detectedTimer === 0) {
            Audio.playDetected();
        }
        detectedTimer += dt;
        if (detectedTimer > 0.25) {
            detectionCount++;
            lives--;
            if (lives <= 0) {
                startDying(true);
                return;
            } else {
                startDying(false);
                return;
            }
        }
    } else {
        detectedTimer = 0;
    }

    Screens.setAlertBar(detected);

    if (checkExit(player, exitTile, collectedShards, totalShards)) {
        Audio.playLevelWin();
        Audio.stopHeartbeat();
        if (level > bestLevel) bestLevel = level;
        showBreakdown();
        return;
    }

    Screens.updateHud(level, score, collectedShards, totalShards, lives, player.maxBombs - player.activeBombs, getPowerupLabel(player));
    Screens.updateDash(getDashCooldownPercent(player));
}

function startDying(isFinalDeath) {
    state = 'dying';
    dyingTimer = 0;
    killPlayer(player);
    Screens.flashDeathOverlay();
    Audio.stopHeartbeat();

    if (isFinalDeath) {
        setTimeout(() => {
            state = 'over';
            if (level > bestLevel) bestLevel = level;
            Screens.showGameOver(score, level, bestLevel);
        }, 1200);
    } else {
        setTimeout(() => {
            respawnPlayer(player);
            detected = false;
            detectedTimer = 0;
            state = 'playing';
            Screens.updateHud(level, score, collectedShards, totalShards, lives, player.maxBombs - player.activeBombs, getPowerupLabel(player));
        }, 1200);
    }
}

function updateDying(dt) {
    dyingTimer += dt;
    updatePlayer(player, walls, dt);
    updateBombs(bombs, explosions, walls, enemies, player, powerups, dt);
}

function showBreakdown() {
    state = 'breakdown';
    breakdownTimer = 0;

    const shardBonus = collectedShards * (100 + level * 20);
    const killBonus = enemiesKilled * 200;
    const timeBonus = Math.max(0, Math.floor((120 - levelElapsed) * 5));
    const stealthPenalty = detectionCount * -150;
    const livesBonus = lives * 300;
    const levelTotal = shardBonus + killBonus + timeBonus + stealthPenalty + livesBonus;
    score += levelTotal;

    Screens.showScoreBreakdown({
        level,
        shardBonus,
        killBonus,
        timeBonus,
        stealthBonus: stealthPenalty,
        livesBonus,
        levelTotal,
        runningScore: score
    });
}

function updateBreakdown(dt) {
    breakdownTimer += dt;
}

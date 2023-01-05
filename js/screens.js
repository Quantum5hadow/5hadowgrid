import * as Audio from './audio.js';

const elements = {
    menu: document.getElementById('screen-menu'),
    over: document.getElementById('screen-over'),
    breakdown: document.getElementById('screen-breakdown')
};

const hud = {
    level: document.getElementById('hud-level'),
    score: document.getElementById('hud-score'),
    shards: document.getElementById('hud-shards'),
    bombs: document.getElementById('hud-bombs'),
    lives: document.getElementById('hud-lives'),
    dash: document.getElementById('dash-fill'),
    alertBar: document.getElementById('alert-bar'),
    power: document.getElementById('hud-power')
};

let onDeployFn, onRetryFn, onMenuFn, onNextLevelFn;

export function init(onDeploy, onRetry, onMenu, onNextLevel) {
    onDeployFn = onDeploy;
    onRetryFn = onRetry;
    onMenuFn = onMenu;
    onNextLevelFn = onNextLevel;

    document.getElementById('btn-deploy').addEventListener('click', () => {
        Audio.playButtonClick();
        onDeployFn();
    });

    document.getElementById('btn-retry').addEventListener('click', () => {
        Audio.playButtonClick();
        onRetryFn();
    });

    document.getElementById('btn-menu-from-over').addEventListener('click', () => {
        Audio.playButtonClick();
        onMenuFn();
    });

    document.getElementById('btn-continue').addEventListener('click', () => {
        Audio.playButtonClick();
        onNextLevelFn();
    });

    const allBtns = document.querySelectorAll('.btn-main');
    allBtns.forEach(b => {
        b.addEventListener('mouseenter', () => Audio.playMenuHover());
    });
}

export function showMenu(bestLevel) {
    hideAll();
    const bestVal = document.getElementById('best-val');
    if (bestVal) bestVal.textContent = bestLevel > 0 ? String(bestLevel).padStart(2, '0') : '\u2014';
    showScreen(elements.menu);
}

export function showGameOver(score, level, bestLevel) {
    document.getElementById('over-score').textContent = Math.floor(score);
    document.getElementById('over-level-stat').textContent = 'REACHED LEVEL ' + String(level).padStart(2, '0');
    hideAll();
    showScreen(elements.over);
}

export function showScoreBreakdown(data) {
    document.getElementById('breakdown-level-label').textContent = 'LEVEL ' + String(data.level).padStart(2, '0');
    document.getElementById('bd-shards').textContent = '+' + data.shardBonus;
    document.getElementById('bd-kills').textContent = '+' + (data.killBonus || 0);
    document.getElementById('bd-time').textContent = '+' + data.timeBonus;
    document.getElementById('bd-stealth').textContent = data.stealthBonus >= 0 ? '+' + data.stealthBonus : String(data.stealthBonus);
    document.getElementById('bd-lives').textContent = '+' + data.livesBonus;
    document.getElementById('bd-total').textContent = Math.floor(data.levelTotal);
    document.getElementById('bd-running-score').textContent = Math.floor(data.runningScore);
    hideAll();
    showScreen(elements.breakdown);
}

export function updateHud(level, score, collected, total, lives, bombsLeft, powerLabel) {
    hud.level.textContent = String(level).padStart(2, '0');
    hud.score.textContent = Math.floor(score);
    hud.shards.textContent = collected + '/' + total;
    hud.bombs.textContent = bombsLeft;
    hud.power.textContent = 'PWR: ' + powerLabel;

    const hearts = [];
    for (let i = 0; i < lives; i++) hearts.push('\u25C6');
    hud.lives.textContent = hearts.join(' ') || '\u2014';
}

export function updateDash(percent) {
    hud.dash.style.width = (percent * 100) + '%';
}

export function setAlertBar(detected) {
    if (detected) {
        hud.alertBar.textContent = 'DETECTED';
        hud.alertBar.className = 'alert-danger';
    } else {
        hud.alertBar.textContent = 'CLEAR';
        hud.alertBar.className = '';
    }
}

export function flashDeathOverlay() {
    const overlay = document.getElementById('death-overlay');
    overlay.classList.remove('hidden');
    overlay.classList.add('flash-active');
    setTimeout(() => {
        overlay.classList.remove('flash-active');
        overlay.classList.add('hidden');
    }, 1200);
}

export function hideAll() {
    Object.values(elements).forEach(el => {
        if (el) el.classList.add('hidden');
    });
    const wrapper = document.getElementById('wrapper');
    if (wrapper) wrapper.classList.remove('hidden');
}

function showScreen(el) {
    if (!el) return;
    const wrapper = document.getElementById('wrapper');
    if (wrapper) wrapper.classList.add('hidden');
    el.classList.remove('hidden');
    el.classList.add('fade-in');
    setTimeout(() => el.classList.remove('fade-in'), 300);
}

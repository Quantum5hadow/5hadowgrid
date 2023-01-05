const keys = {};
const justPressed = {};
const consumed = {};

const GAME_KEYS = new Set([
    'w', 'a', 's', 'd',
    'W', 'A', 'S', 'D',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    ' ', 'e', 'E'
]);

function onKeyDown(e) {
    if (GAME_KEYS.has(e.key)) {
        e.preventDefault();
    }
    if (!keys[e.key]) {
        justPressed[e.key] = true;
    }
    keys[e.key] = true;
}

function onKeyUp(e) {
    keys[e.key] = false;
    justPressed[e.key] = false;
    consumed[e.key] = false;
}

function onBlur() {
    for (const key in keys) {
        keys[key] = false;
        justPressed[key] = false;
        consumed[key] = false;
    }
}

export function init() {
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
}

export function isDown(key) {
    return !!keys[key];
}

export function wasPressed(key) {
    if (justPressed[key] && !consumed[key]) {
        consumed[key] = true;
        justPressed[key] = false;
        return true;
    }
    return false;
}

export function resetAll() {
    for (const key in keys) {
        keys[key] = false;
        justPressed[key] = false;
        consumed[key] = false;
    }
}

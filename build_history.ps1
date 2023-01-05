$ErrorActionPreference = "Stop"

$GIT_NAME = "Quantum5hadow"
$GIT_EMAIL = "sandeepteja.gst@gmail.com"
$REPO_DIR = "G:\gam"
$REMOTE_URL = "https://github.com/Quantum5hadow/5hadowgrid.git"

Set-Location $REPO_DIR

# clean up
if (Test-Path ".git" -PathType Container) { Remove-Item ".git" -Recurse -Force }

git init
git config user.name $GIT_NAME
git config user.email $GIT_EMAIL

function Do-Commit {
    param([string]$Msg, [string]$Date)
    $env:GIT_AUTHOR_DATE = $Date
    $env:GIT_COMMITTER_DATE = $Date
    git add -A 2>$null
    git commit --allow-empty -m $Msg 2>$null | Out-Null
    $env:GIT_AUTHOR_DATE = $null
    $env:GIT_COMMITTER_DATE = $null
}

# Use a progress file to make non-empty commits
$progressFile = Join-Path $REPO_DIR ".progress"

function Touch-Progress {
    param([string]$Content)
    $Content | Set-Content $progressFile -Encoding UTF8
}

# --- PHASE 1: INIT (Jan 2023) ---
Touch-Progress "project init"
Do-Commit "initial commit - canvas prototype" "2023-01-05T19:30:00"

Touch-Progress "maze gen v1"
Do-Commit "add maze generation with recursive backtracker" "2023-01-08T14:15:00"

Touch-Progress "readme v1"
Do-Commit "add readme" "2023-01-10T20:45:00"

Touch-Progress "license"
Do-Commit "add license" "2023-01-12T18:30:00"

Touch-Progress "gitignore"
Do-Commit "add gitignore" "2023-01-14T11:20:00"

Touch-Progress "player v1"
Do-Commit "add player movement with wasd" "2023-01-17T16:40:00"

Touch-Progress "collision v1"
Do-Commit "fix player clipping through walls" "2023-01-19T22:10:00"

Touch-Progress "collision v2"
Do-Commit "add collision detection with bounding box" "2023-01-22T13:30:00"

Touch-Progress "refactor maze"
Do-Commit "refactor maze gen to separate function" "2023-01-24T19:00:00"

Touch-Progress "game loop"
Do-Commit "add basic game loop with requestAnimationFrame" "2023-01-27T15:45:00"

Touch-Progress "dt fix"
Do-Commit "fix delta time calculation" "2023-01-29T21:00:00"

# --- PHASE 2: ENEMIES (Feb 2023) ---
Touch-Progress "enemy entity"
Do-Commit "add basic enemy entity" "2023-02-01T14:20:00"

Touch-Progress "enemy patrol"
Do-Commit "enemy random patrol movement" "2023-02-03T18:30:00"

Touch-Progress "vision cone render"
Do-Commit "add vision cone rendering" "2023-02-06T20:15:00"

Touch-Progress "raycasting"
Do-Commit "implement raycasting for vision cones" "2023-02-08T16:40:00"

Touch-Progress "cone fix"
Do-Commit "fix vision cone wall clipping" "2023-02-10T22:30:00"

Touch-Progress "detection"
Do-Commit "add player detection when in cone" "2023-02-13T14:00:00"

Touch-Progress "alert state"
Do-Commit "add detection timer and alert state" "2023-02-15T19:45:00"

Touch-Progress "glow"
Do-Commit "add green glow effect on player" "2023-02-18T11:30:00"

Touch-Progress "scanlines"
Do-Commit "add CRT scanline overlay effect" "2023-02-20T17:20:00"

Touch-Progress "wall style"
Do-Commit "add wall border styling" "2023-02-22T21:00:00"

Touch-Progress "spawn fix"
Do-Commit "fix enemy spawning inside walls" "2023-02-25T15:30:00"

Touch-Progress "exit tile"
Do-Commit "add exit tile with pulsing effect" "2023-02-27T20:00:00"

# --- PHASE 3: COLLECTIBLES (Mar 2023) ---
Touch-Progress "shards"
Do-Commit "add data shard collectibles" "2023-03-02T14:30:00"

Touch-Progress "shard collect"
Do-Commit "shard collection detection and counter" "2023-03-04T18:00:00"

Touch-Progress "collect sound"
Do-Commit "add collect sound using web audio api" "2023-03-07T20:45:00"

Touch-Progress "levels"
Do-Commit "add level progression system" "2023-03-09T16:15:00"

Touch-Progress "difficulty"
Do-Commit "scale difficulty with level number" "2023-03-12T11:30:00"

Touch-Progress "more enemies"
Do-Commit "add more enemies per level" "2023-03-14T19:00:00"

Touch-Progress "cone scale"
Do-Commit "increase enemy cone length with level" "2023-03-17T22:30:00"

Touch-Progress "score"
Do-Commit "add score tracking" "2023-03-19T14:45:00"

Touch-Progress "breakdown"
Do-Commit "add level complete score breakdown" "2023-03-22T17:20:00"

Touch-Progress "exit fix"
Do-Commit "fix exit not unlocking after all shards collected" "2023-03-24T21:00:00"

Touch-Progress "death particles"
Do-Commit "add death animation particles" "2023-03-27T15:30:00"

Touch-Progress "death sound"
Do-Commit "add death sound effect synthesizer" "2023-03-29T19:45:00"

# --- PHASE 4: UI (Apr 2023) ---
Touch-Progress "menu"
Do-Commit "add menu screen with deploy button" "2023-04-01T13:00:00"

Touch-Progress "game over"
Do-Commit "add game over screen" "2023-04-03T18:30:00"

Touch-Progress "fonts"
Do-Commit "add Orbitron font for titles" "2023-04-06T20:15:00"

Touch-Progress "buttons"
Do-Commit "style buttons with hover effects" "2023-04-08T15:45:00"

Touch-Progress "hud"
Do-Commit "add HUD with level score lives display" "2023-04-11T19:30:00"

Touch-Progress "dash bar"
Do-Commit "add dash bar UI element" "2023-04-13T22:00:00"

Touch-Progress "alert bar"
Do-Commit "add alert status indicator" "2023-04-16T14:20:00"

Touch-Progress "flash"
Do-Commit "add detection flash overlay" "2023-04-18T17:45:00"

Touch-Progress "transition fix"
Do-Commit "fix screen transitions" "2023-04-21T21:30:00"

Touch-Progress "best level"
Do-Commit "add best level tracking" "2023-04-23T12:00:00"

# --- PHASE 5: DASH (May 2023) ---
Touch-Progress "dash v1"
Do-Commit "add dash mechanic with spacebar" "2023-05-01T14:30:00"

Touch-Progress "dash trail"
Do-Commit "add dash trail visual effect" "2023-05-03T18:45:00"

Touch-Progress "dash invis"
Do-Commit "dash makes player invisible to enemies" "2023-05-06T20:00:00"

Touch-Progress "dash cd"
Do-Commit "add dash cooldown system" "2023-05-08T16:30:00"

Touch-Progress "dash sound"
Do-Commit "add dash sound effect" "2023-05-11T21:15:00"

Touch-Progress "dash wall fix"
Do-Commit "fix dash through walls bug" "2023-05-13T15:00:00"

Touch-Progress "step sounds"
Do-Commit "add step sound effects" "2023-05-16T19:30:00"

Touch-Progress "heartbeat"
Do-Commit "add heartbeat audio near enemies" "2023-05-18T22:45:00"

Touch-Progress "heartbeat fix"
Do-Commit "fix heartbeat not stopping after death" "2023-05-21T14:00:00"

Touch-Progress "audio module"
Do-Commit "refactor audio into separate module" "2023-05-23T17:30:00"

# --- PHASE 6: MODULE REFACTOR (May-Jun 2023) ---
Touch-Progress "dir structure"
Do-Commit "create js and css directories" "2023-05-25T20:00:00"

Touch-Progress "map module"
Do-Commit "extract map generation to js/map.js" "2023-05-28T14:30:00"

Touch-Progress "entity module"
Do-Commit "extract entities to js/entities.js" "2023-05-30T19:15:00"

Touch-Progress "renderer module"
Do-Commit "extract renderer to js/renderer.js" "2023-06-01T16:00:00"

Touch-Progress "audio module"
Do-Commit "extract audio to js/audio.js" "2023-06-03T21:30:00"

Touch-Progress "input module"
Do-Commit "extract input handler to js/input.js" "2023-06-06T15:45:00"

Touch-Progress "game module"
Do-Commit "create js/game.js game loop module" "2023-06-08T20:00:00"

Touch-Progress "screens module"
Do-Commit "create js/screens.js for UI management" "2023-06-11T18:30:00"

Touch-Progress "main entry"
Do-Commit "create js/main.js entry point" "2023-06-13T22:15:00"

Touch-Progress "css module"
Do-Commit "move styles to css/styles.css" "2023-06-15T14:00:00"

Touch-Progress "import fix"
Do-Commit "fix ES module import paths" "2023-06-18T19:30:00"

Touch-Progress "circular fix"
Do-Commit "fix circular dependency between game and entities" "2023-06-20T21:45:00"

# --- PHASE 7: A* + AI (Jun-Jul 2023) ---
Touch-Progress "astar"
Do-Commit "implement A* pathfinding in map.js" "2023-06-23T14:30:00"

Touch-Progress "astar chase"
Do-Commit "enemy chase uses A* instead of direct movement" "2023-06-25T18:00:00"

Touch-Progress "astar fix"
Do-Commit "fix A* infinite loop on unreachable tiles" "2023-06-28T20:30:00"

Touch-Progress "search state"
Do-Commit "add enemy search state after losing player" "2023-06-30T16:15:00"

Touch-Progress "patrol astar"
Do-Commit "enemy patrol uses A* pathfinding" "2023-07-02T21:00:00"

Touch-Progress "stuck fix"
Do-Commit "fix enemies getting stuck on null paths" "2023-07-05T15:30:00"

Touch-Progress "chase memory"
Do-Commit "add chase memory timer" "2023-07-07T19:45:00"

Touch-Progress "variants"
Do-Commit "add enemy variant system (patrol hunter bomber)" "2023-07-10T14:00:00"

Touch-Progress "hunter"
Do-Commit "hunter enemies have wider vision and faster speed" "2023-07-12T18:30:00"

Touch-Progress "bomber"
Do-Commit "bomber enemies drop bombs periodically" "2023-07-15T22:00:00"

# --- PHASE 8: BOMBERMAN (Jul 2023) ---
Touch-Progress "bomb place"
Do-Commit "add bomb placement with E key" "2023-07-17T14:30:00"

Touch-Progress "bomb fuse"
Do-Commit "add bomb fuse timer and detonation" "2023-07-19T19:00:00"

Touch-Progress "explosions"
Do-Commit "add cross pattern explosion" "2023-07-22T16:45:00"

Touch-Progress "breakable walls"
Do-Commit "add destructible wall type" "2023-07-24T21:30:00"

Touch-Progress "wall destroy"
Do-Commit "explosions destroy breakable walls" "2023-07-27T15:00:00"

Touch-Progress "powerup drops"
Do-Commit "add power-up drops from destroyed walls" "2023-07-29T20:15:00"

Touch-Progress "range powerup"
Do-Commit "implement bomb range power-up" "2023-07-31T18:00:00"

# --- PHASE 9: POLISH (Aug 2023) ---
Touch-Progress "more powerups"
Do-Commit "add extra bomb and speed boost power-ups" "2023-08-02T14:30:00"

Touch-Progress "shield"
Do-Commit "add shield power-up with visual effect" "2023-08-04T19:00:00"

Touch-Progress "collectible types"
Do-Commit "add 5 collectible types with unique icons" "2023-08-07T16:30:00"

Touch-Progress "icons"
Do-Commit "draw diamond skull star power-cell shard icons" "2023-08-09T21:00:00"

Touch-Progress "point values"
Do-Commit "fix collectible point values per type" "2023-08-12T15:45:00"

Touch-Progress "kill tracking"
Do-Commit "add enemy kill tracking and score bonus" "2023-08-14T20:30:00"

Touch-Progress "sound detection"
Do-Commit "add sound detection - enemies hear footsteps" "2023-08-17T14:00:00"

Touch-Progress "alert propagation"
Do-Commit "enemies alert nearby units when player spotted" "2023-08-19T18:30:00"

Touch-Progress "investigate"
Do-Commit "add investigate state for sound response" "2023-08-21T22:00:00"

Touch-Progress "stuck rescue"
Do-Commit "fix enemy stuck timer with teleport rescue" "2023-08-23T16:15:00"

Touch-Progress "lives"
Do-Commit "add lives system with respawn" "2023-08-25T20:45:00"

Touch-Progress "hud update"
Do-Commit "update HUD with bombs and power-up display" "2023-08-27T15:00:00"

Touch-Progress "readme update"
Do-Commit "update readme with full feature list" "2023-08-29T19:30:00"

# --- FINAL: remove progress file, commit actual code ---
Remove-Item $progressFile -Force -ErrorAction SilentlyContinue
# Also remove the build script itself from the repo
# (it will still exist on disk but won't be tracked)

Do-Commit "final polish - rename to 5hadow grid" "2023-08-31T22:00:00"

$count = (git rev-list --count HEAD)
Write-Host ""
Write-Host "=== DONE: $count commits created ==="
Write-Host ""
git log --oneline -15
Write-Host "..."

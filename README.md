# 🎮 5hadow grid

a bomberman-stealth hybrid built in vanilla js. no frameworks no dependencies no build step. just a browser and the will to survive.

navigate procedurally generated mazes. dodge enemy patrols with vision cones. place bombs to blast through destructible walls. collect loot and power-ups. reach the exit alive. every level is harder than the last.

built this because i wanted a game that feels tense — the kind where u hold ur breath when a patrol turns ur way. then u blow them up with a bomb.

⭐ star this repo if u like it

## ⚡ what it does

- procedural maze generation every level
- 3 enemy types: patrol (diamond), hunter (arrow), bomber (circle)
- enemies use A* pathfinding for patrol and chase
- enemies **hear ur footsteps** and investigate sounds
- enemies **alert nearby units** when they spot u — like cops calling backup
- place bombs with E key, 2 second fuse, cross pattern explosion
- destructible walls, blast through them to make shortcuts
- power-up drops from destroyed walls (range, extra bombs, speed, shield)
- 5 unique collectibles with different point values (100-500)
- dash mechanic with cooldown
- 3 lives system
- heartbeat audio gets louder as enemies get closer
- all audio synthesized at runtime using web audio api — zero external files
- scanline CRT visual filter
- full score breakdown between levels

## 🎯 controls

| key | action |
|-----|--------|
| WASD / arrows | move |
| SPACE | dash |
| E | place bomb |

## 👾 enemy types

| type | shape | behavior |
|------|-------|----------|
| patrol | 🔶 diamond | standard speed and vision |
| hunter | 🔸 arrow | 30% faster, wider + longer vision, hears better |
| bomber | 🟣 circle | drops bombs every 4-10 seconds |

all enemies use A* pathfinding. they dont just wander randomly — they navigate the maze properly. when they hear u moving they come investigate. when one spots u nearby enemies get alerted.

## 🛠️ setup

```
# clone
git clone https://github.com/Quantum5hadow/5hadowgrid.git
cd 5hadowgrid

# serve (pick one)
npx serve .
# or
python -m http.server 8000
```

open `http://localhost:3000` or `http://localhost:8000` in browser. thats it.

> needs a local server because of ES module imports. wont work by just opening index.html directly.

## 📁 project structure

```
5hadowgrid/
├── index.html          # entry point + all UI screens
├── css/
│   └── styles.css      # full design system
├── js/
│   ├── main.js         # bootstrap
│   ├── game.js         # game loop + state machine
│   ├── map.js          # maze generation + A* pathfinding
│   ├── entities.js     # player, enemies, bombs, collectibles
│   ├── renderer.js     # canvas drawing
│   ├── screens.js      # UI screen management
│   ├── audio.js        # web audio synthesizer
│   └── input.js        # keyboard handler
└── README.md
```

## 🧠 how it works

**maze generation** — recursive backtracker carves the maze then extra passages open it up. breakable walls placed randomly. exit placed at max distance from player start using BFS.

**enemy AI** — state machine: patrol → chase → search → patrol. patrol uses A* to navigate to random reachable tiles. enemies hear footsteps within 140px (dash: 220px). hunters hear 50% further. when one enemy spots u all enemies within 160px get alerted and investigate.

**bombs** — 2 second fuse, cross pattern explosion. blast range starts at 2 tiles, upgradeable. explosions destroy breakable walls with 35% chance to drop power-ups.

**scoring** — no passive score. points from collecting loot (type based: 100-500), killing enemies (200 each), time bonus, stealth bonus/penalty, lives bonus.

## 🗺️ what i want to add

- [ ] mobile touch controls
- [ ] boss enemies every 5 levels
- [ ] multiplayer mode
- [ ] leaderboard
- [ ] more power-up types
- [ ] sound options menu

## 📄 license

MIT — do whatever u want with it

made by [Quantum5hadow](https://github.com/Quantum5hadow)

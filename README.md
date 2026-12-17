# ASHOON: The Last Ember

A crisp, high-definition 2D action-RPG platformer for the browser. You play an Ember-bearer crossing six biomes to reach the Void Tyrant. It runs in native HTML5 Canvas 2D with no build step.

**Play:** https://namanotfound-byte.github.io/ashoon-play/

A game by **Aadi, Naitik, Rishaan & Naman**.

## The world
| Chapter | Biome | Rooms | Boss |
|---|---|---|---|
| I | The Blighted Wood | Blighted Verge, Rotting Path, Thorn Hollow, Lair of Thornmaw | **Thornmaw** (unlocks Double Jump) |
| II | The Ashen Village | Village Gate, Village Square (Elder Maren, Brann the Blacksmith) | — |
| III | The Bone Crypt | Crypt Halls, Throne of the Ossuary King | **The Ossuary King** (unlocks Astral Nova) |
| IV | The Crystal Hollow | Singing Galleries, Geode of Morrowgaunt | **Morrowgaunt** (unlocks Shadow Dash Surge) |
| V | Frostpeak Ridge | Frozen Ascent, Summit of Glacia | **Glacia** |
| VI | The Fallen Citadel | Citadel Gate, Throne Approach, Throne of the Void Tyrant | **The Void Tyrant**, then the credits |

There are 15 hand-made rooms and 14 Checkpoint Braziers. A brazier lights up and saves your progress to `localStorage` as soon as you walk past it. Press **E** at a lit brazier to restore full HP and Lux and refill all 3 Draughts. When you die, you respawn at the last brazier you lit.

## Races
Human (balanced) · Demon (higher attack) · Ghost (faster Lux regen) · Orc (higher max HP)

## Controls
| Action | Keys |
|---|---|
| Move | A / D or ← / → |
| Jump | Space, W, ↑ or Z. Hold for a higher jump. Hold ↓ and press Jump to drop through wooden planks. |
| Attack | J, X or left click. Use ↑ + Attack for an upward slash and ↓ + Attack in mid-air for a pogo. |
| Dash | Shift, K, L or right click |
| Lux Bolt | F, C or V |
| Draught (heal) | Q |
| Interact | E (rest, talk, upgrade your weapon, read lore) |
| World map | M or Tab |
| Pause / audio | Esc or P |

Brann the Blacksmith reforges your sword in exchange for Lux Shards: Basic Sword → Iron Blade → Steel Cleaver → Dawnbreaker.

## Run locally
```
python3 -m http.server 8000
# open http://localhost:8000
```

## Project layout
- `index.html`: the title screen and canvas
- `src/engine.js`: input (checks both `e.code` and `e.key`), WebAudio SFX, and particles
- `src/levels.js`: the 6 biomes and 15 rooms
- `src/art.js`: vector-painted terrain, props, the hero, monsters and bosses
- `src/game.js`: physics, combat, enemies, bosses, checkpoints, the HUD, the map, pause and the credits
- `assets/bg`: painted 1280×720 backdrops
- `assets/music`: CC0 tracks
- `assets/fonts`: Cinzel and Lato (OFL)
- `tests/test_hd.py`: Playwright end-to-end test (jumps, checkpoints, combat, all rooms, bosses, 0 console errors)
- `legacy_pygame/`: the original Python/pygame version, archived

For automated tests, `window.__ASHOON_DEBUG__` exposes read-only game state.

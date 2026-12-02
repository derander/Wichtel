# Wichtel-Abenteuer 🎅

A small 3D jump & run for kids (5–7), built with HTML and [Three.js](https://threejs.org).

A cute little Wichtel (gnome) with a red Christmas hat and a big nose sneaks through a house
at night with his tiny lantern. To him, a shoe is a mountain! He collects gummy bears and
grabs the shiny diamond at the end of each room.

**But watch out:** when you hear footsteps and see light under the door, a grown-up is coming.
Press **duck** quickly to hide before the light goes on. If they see you, or you fall into a
hole, the room starts over.

## Play

It is made for **mobile** (phone or tablet in landscape) but also runs on a computer. Open `index.html` in a browser. It also works offline by double-clicking it, because Three.js
is in `lib/`. On tablets and phones, hold the device in **landscape**.

| Action | Touch | Keyboard |
| --- | --- | --- |
| Walk | ◀ ▶ (bottom left) | ← → / A D |
| Jump | ⬆ (bottom right) | Space / ↑ / W |
| Duck / hide | hat button | ↓ / S |
| Pause | ⏸ | Esc / P |

## Levels

1. The hallway: learn to jump (no light yet)
2. The living room: the first grown-up comes in, so hide!
3. The kitchen: stairs made of books
4. The kids' room: a block tower and toys
5. The Christmas room: tree, fireplace, presents, and lots of light checks

Your progress (unlocked rooms, diamonds, best gummy-bear count) is saved in the browser.
The game is in German by default. The **EN/DE** button on the title screen switches to English and back.

## Files

- `index.html`: page, HUD, touch controls, menus
- `game.js`: the whole game (models, levels, physics, sound, music)
- `lib/three.min.js`: Three.js r149 (MIT license, see `lib/three-LICENSE`)

All graphics and sounds are generated in code. There are no image or audio files.

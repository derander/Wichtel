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
| Sledge: brake / faster (rooms 16–20) | ◀ / ▶ | ← / → |
| Jump | ⬆ (bottom right) | Space / ↑ / W |
| Duck / hide | hat button | ↓ / S |
| Golden ball on/off (rooms 11–15) | 👑 crown button | C / E / Shift |
| Dig up / down (as a ball) | ▲ ▼ (left) or ⬆ / hat | ↑ ↓ |
| Pause | ⏸ | Esc / P |

## Levels

**Part 1: Wichtel 🎅**

1. The hallway: learn to jump (no light yet)
2. The living room: the first grown-up comes in, so hide!
3. The kitchen: stairs made of books
4. The kids' room: a block tower and toys
5. The Christmas room: at the end, climb the big Christmas tree. The diamond is the star on top.
   The grown-up keeps coming back. Ducking on a branch makes you drop down, so get down to
   the floor quickly and hide there.

After room 5, the five diamonds turn the Wichtel into **Super-Wichtel**: big biceps, a cape,
and he can hang on the candy-striped ropes.

**Part 2: Super-Wichtel 💪**

6. The bathroom
7. The study
8. The attic
9. The playroom
10. Christmas night

Big holes have ropes with golden rings. Jump to a ring to grab it, then hold the arrow in the
direction you want to swing. Press jump to let go. The bigger the swing, the further you fly.
There is solid ground between the holes, so you can always duck and hide. After room 10, the
diamonds crown him **Wichtel-König**.

**Part 3: Wichtel-König 👑**

11. The cellar
12. The storeroom
13. The staircase
14. The garage
15. The throne room

The rooms are separated by thick walls and floors. Press the **crown** to roll up into a spiky
golden ball (like a Christmas ornament). New ▲ ▼ buttons appear on the left. The ball digs
through walls in every direction, and inside a wall there is no gravity. Some rooms are higher
up, so dig upwards first. If you come out too low, you drop into the lower room and dig back.
In a room, ▲ makes the ball hop, and holding it digs into the ceiling. Metal pipes can't be dug.
When the light comes on, a ball that **holds still** looks like a decoration and is safe.
A moving ball gets caught. Press the crown again to become the Wichtel (not inside a wall).
After room 15 he gets a sledge and becomes the **Schlittenkönig**.

**Part 4: Schlittenkönig 🛷**

16. The garden: learn to hop over snowballs and fences (no light yet)
17. The washing-line yard: duck under frozen socks; an icy slide
18. The sledding hill: jump the frozen streams (go faster with ▶, or hop at the edge)
19. The pine forest: low branches, and a car drives by down in the valley
20. The big ride: everything together, all the way home

Outside in the snowy garden at night, the sledge slides downhill by itself. ▶ makes it faster,
◀ brakes (not on ice). Jump hops over snowballs, fences and stumps. Duck lies flat under
hanging socks and branches. When the grown-up comes out (the garden lamp goes on) or a car's
headlights shine, brake to a stop and duck: lying still in the snow, he looks like a snowball.
If you crash or get caught, you start again at the last red flag (it turns green when you pass it).
The rooms end at an igloo. In room 20 the diamond lies under the big Christmas tree in front of
the house. Then the camera flies up over the garden while "Jingle Bells" plays: Frohe Weihnachten!

Worlds 1 to 3 end with a transformation scene. The background turns a plain colour, the Wichtel
flies in from far away and grows big, and the diamonds make him change.

Your progress (unlocked rooms, diamonds, best gummy-bear count) is saved in the browser.
The game is in German by default. The **EN/DE** button on the title screen switches to English and back.

## Files

- `index.html`: page, HUD, touch controls, menus
- `game.js`: the whole game (models, levels, physics, sound, music)
- `lib/three.min.js`: Three.js r149 (MIT license, see `lib/three-LICENSE`)

All graphics and sounds are generated in code. There are no image or audio files.

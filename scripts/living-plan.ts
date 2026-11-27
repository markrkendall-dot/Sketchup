// The downstairs living room of 2926 Wesley (docs/examples/living-room.json): the shell only, as it
// stands (walls, windows, doors, the dog door), from MK's description of 27 Nov 2026. No photos yet.
//
// GIVEN by MK:
//   - the room: 19 ft east to west, 11'5" north to south, at the south end of the house;
//   - south wall: six windows; east wall: three windows (both outside walls);
//   - north wall: a wide entrance into the house at its west end, and a smaller door to the outside
//     at its east end;
//   - west wall: an inside wall, solid but for a dog door 2 ft wide and 3 ft high at the floor, at
//     its south end.
//
// NOT MEASURED, every one a placeholder to correct from the photos and a tape: the ceiling (taken as
// the kitchen's 9 ft); the wall thicknesses (the kitchen's 6.5" all round, though the west wall and
// the west part of the north wall are inside walls); each window's size, sill and place (drawn
// equal and evenly spaced); the wide entrance's width, height and place; the outside door's size,
// place and swing; how far the dog door is from the corner; the finishes.
// Not modelled: where the house's east face meets the north wall (between the entrance and the
// outside door), what is beyond any wall, furniture.
//
// Coordinates: inches, x from the west wall's inside face east, y from the north wall's inside face
// south. Walls are drawn on centerlines.
import type { Id, Plan, Vec2 } from '../src/model/types';
import { createEmptyPlan } from '../src/model/plan';
import { firstStructure } from '../src/model/structures';
import { getPlan } from '../src/store/planStore';
import { addOpeningAt, drawWalls, label, roof, stableIds, store, win } from './planLib';

/** The room's inside faces: 19 ft east to west, 11'5" north to south (MK). */
export const ROOM = { w: 228, d: 137 };
/** A guess: the kitchen's measured ceiling. */
export const CEILING = 108;
/** A guess: the kitchen's outside walls. */
const TE = 6.5;
const TRIM_WHITE = '#f1efe9';

/** The windows (guesses): 28" x 60", sill 24", evenly spaced along their walls. */
const WINDOW = { width: 28, height: 60, sill: 24 };
export const SOUTH_WINDOWS = 6;
export const EAST_WINDOWS = 3;
/** The wide entrance (guess): 6 ft wide, 7 ft high, its west jamb 6" from the west wall. */
const ENTRANCE = { width: 72, height: 84, x: 6 + 36 };
/** The outside door (guess): 32" x 80", its east jamb 8" from the east wall, swinging in. */
const EXIT = { width: 32, height: 80, x: ROOM.w - 8 - 16 };
/** The dog door: 2 ft x 3 ft (MK); its south jamb 6" from the south wall (guess). */
const DOG_DOOR = { width: 24, height: 36, y: ROOM.d - 6 - 12 };

/** The middles of n equal bays along a wall of the given length. */
const bays = (n: number, length: number): number[] => Array.from({ length: n }, (_, i) => ((i + 0.5) * length) / n);

function room(lid: Id): void {
  store().updateLevel(lid, { name: 'Main Floor', wallHeight: CEILING, floorThickness: 12 });
  store().updateSettings({ defaultExteriorThickness: TE });
  const h = TE / 2;
  const box = [
    { x: -h, y: -h },
    { x: ROOM.w + h, y: -h },
    { x: ROOM.w + h, y: ROOM.d + h },
    { x: -h, y: ROOM.d + h },
  ];
  store().updateWalls(lid, drawWalls(lid, box, TE, true), { finish: 'plain', color: TRIM_WHITE });
  for (const x of bays(SOUTH_WINDOWS, ROOM.w)) win(lid, { x, y: ROOM.d + h }, WINDOW.width, WINDOW.height, 1, 2, { sill: WINDOW.sill });
  for (const y of bays(EAST_WINDOWS, ROOM.d)) win(lid, { x: ROOM.w + h, y }, WINDOW.width, WINDOW.height, 1, 2, { sill: WINDOW.sill });
  // North wall: the wide entrance into the house at the west end, the door to the outside at the east end.
  addOpeningAt(lid, { x: ENTRANCE.x, y: -h }, { type: 'passage', width: ENTRANCE.width, height: ENTRANCE.height, sill: 0 });
  addOpeningAt(lid, { x: EXIT.x, y: -h }, { type: 'door', width: EXIT.width, height: EXIT.height, into: { x: 0, y: 1 }, leafColor: TRIM_WHITE });
  // West wall: the dog door, a plain hole at the floor.
  addOpeningAt(lid, { x: -h, y: DOG_DOOR.y }, { type: 'passage', width: DOG_DOOR.width, height: DOG_DOOR.height, sill: 0 });
  label(lid, 'Living Room', { x: ROOM.w / 2, y: ROOM.d / 2 }, 'existing', { wallFinish: 'paint', wallColor: '#e6e3da', floorFinish: 'boards', floorColor: '#8c6f50', ceilingFinish: 'paint', ceilingColor: '#f4f3ee' });
  roof(lid, { shape: 'flat', outline: box, ridgeAngle: 0, pitch: 0, overhang: 12 }, '#5b5852', 0);
}

/** Build the living room plan in the store and return it (the store is left holding it). */
export function buildLivingPlan(): Plan {
  store().setPlan(createEmptyPlan('2926 Wesley living room (the shell; sizes of openings are guesses)', 'single'));
  const [lid] = firstStructure(getPlan()).levelOrder;
  room(lid);
  // Where to stand: facing each wall from the middle of the room.
  const view = (name: string, at: Vec2, yaw: number) => {
    if (!store().addView({ name, levelId: lid, at, yaw, pitch: -0.05 })) throw new Error(`view ${name} rejected`);
  };
  view('The south windows', { x: ROOM.w / 2, y: 30 }, Math.PI);
  view('The east windows', { x: 60, y: ROOM.d / 2 }, -Math.PI / 2);
  view('The north wall', { x: ROOM.w / 2, y: ROOM.d - 24 }, 0);
  view('The west wall and dog door', { x: ROOM.w - 60, y: ROOM.d / 2 }, Math.PI / 2);
  return getPlan();
}

/** The living room plan as the JSON text of docs/examples/living-room.json (stable ids, fixed date). */
export function buildLivingJson(): string {
  return stableIds(buildLivingPlan(), 'plan-living-room');
}

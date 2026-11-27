// The downstairs living room of 2926 Wesley (docs/examples/living-room.json): the shell only, as it
// stands (walls, windows, doors, the dog door), from MK's description and four photos of 27 Nov 2026:
// 01 facing east, 02 facing south, 03 facing north, 04 facing west. Photos 03 and 04 are in
// docs/living/photos/; 01 and 02 show a family member and are not kept in the repository.
//
// GIVEN by MK:
//   - the room: 19 ft east to west, 11'5" north to south, at the south end of the house;
//   - south wall: six windows; east wall: three windows (both outside walls);
//   - north wall: a wide entrance into the house at its west end, and a smaller door to the outside
//     at its east end;
//   - west wall: an inside wall, solid but for a dog door 2 ft wide and 3 ft high at the floor, at
//     its south end;
//   - measured (27 Nov 2026): the ceiling 10'5.5"; from the top of the window sill to the ceiling
//     7'4" (so the sill is 37.5" up); the window opening 5'10" high.
//
// READ OFF THE PHOTOS, not measured (scaled from the room's two given lengths; good to an inch or
// two at best, so measure before building anything to them):
//   - the windows: nine alike, one-over-one double-hung, about 22" wide inside 4.5" casings;
//     casings about 3" apart;
//   - the doors' height: about 8 ft (their casings top out about 8" under the windows', photo 01);
//   - south wall (photo 02): two groups of three with a wider pier (about 6.5") in the middle, the
//     end casings about 11" from each corner;
//   - east wall (photo 01): three, centred, the end casings about 19" from each corner;
//   - the wide entrance (photos 03 and 04): a pair of full-glass doors, about 5 ft wide, swinging
//     into this room, its casing against the west wall;
//   - the outside door (photos 01 and 03): full glass, about 32" wide, hinged on its east jamb,
//     swinging in, its casing against the east wall;
//   - the dog door (photos 02 and 04): its south side about 10" from the south wall;
//   - olive-green walls, white trim and ceiling, a dark wood floor.
// GUESSED: the wall thicknesses (the kitchen's 6.5" all round, though the west wall and the west
// part of the north wall are inside walls).
// Not modelled: where the house's east face meets the north wall (between the entrance and the
// outside door), what is beyond any wall, the casings on the inside face (the app trims the
// outside face only), the doors' single panes (drawn as two), the mini-split over the television, the ceiling fan, the
// roller shades, the rugs, furniture.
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
/** Measured: 10'5.5". */
export const CEILING = 125.5;
/** A guess: the kitchen's outside walls. */
const TE = 6.5;
const TRIM_WHITE = '#f1efe9';

/** The casings (photos): about 4.5" wide, white. */
const CASING = 4.5;
/** The windows, one over one: 70" high with the sill 88" under the ceiling (measured); 22" wide (photos). */
export const WINDOW = { width: 22, height: 70, sill: CEILING - 88 };
/** A window with its casings, and the wall between two casings (photos). */
const UNIT = WINDOW.width + 2 * CASING;
const PIER = 3.25;
/** The south wall's wider pier between its two groups of three (photo 02). */
const MID_PIER = 6.5;
const pitch = UNIT + PIER;
const southStart = (ROOM.w - 6 * UNIT - 4 * PIER - MID_PIER) / 2 + UNIT / 2;
/** The six south windows' middles, west to east. */
export const SOUTH_WINDOWS = [0, 1, 2].map((i) => southStart + i * pitch).concat([0, 1, 2].map((i) => ROOM.w - southStart - (2 - i) * pitch));
/** The three east windows' middles, north to south, centred on the wall. */
export const EAST_WINDOWS = [-1, 0, 1].map((i) => ROOM.d / 2 + i * pitch);
/** The wide entrance (photos 03 and 04): a pair of full-glass doors, 5 ft x 8 ft, its casing against the west wall. */
const ENTRANCE = { width: 60, height: 96, x: CASING + 1.5 + 30 };
/** The outside door (photos 01 and 03): 32" x 8 ft, its casing against the east wall. */
const EXIT = { width: 32, height: 96, x: ROOM.w - CASING - 0.5 - 16 };
/** The dog door: 2 ft x 3 ft (MK); its south side about 10" from the south wall (photo 04). */
const DOG_DOOR = { width: 24, height: 36, y: ROOM.d - 10 - 12 };
/** Olive-green walls, white trim and ceiling, a dark wood floor (photos). */
const OLIVE = '#737a55';
const DARK_FLOOR = '#3b2a22';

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
  const window = { sill: WINDOW.sill, trim: CASING };
  for (const x of SOUTH_WINDOWS) win(lid, { x, y: ROOM.d + h }, WINDOW.width, WINDOW.height, 1, 2, window);
  for (const y of EAST_WINDOWS) win(lid, { x: ROOM.w + h, y }, WINDOW.width, WINDOW.height, 1, 2, window);
  // North wall (drawn west to east, so its right side is this room): the pair of glass doors into
  // the house at the west end, the glass door to the outside at the east end, hinged on its east jamb.
  // Each leaf is one pane of glass in the photos; the app glazes a swing door only with two or more
  // lites, so they are drawn as two panes with a bar across the middle.
  const glass = { lites: { cols: 1, rows: 2 }, leafColor: TRIM_WHITE, trim: CASING };
  addOpeningAt(lid, { x: ENTRANCE.x, y: -h }, { type: 'door', width: ENTRANCE.width, height: ENTRANCE.height, sashes: 2, swing: { hinge: 'a', side: 'right' }, ...glass });
  addOpeningAt(lid, { x: EXIT.x, y: -h }, { type: 'door', width: EXIT.width, height: EXIT.height, swing: { hinge: 'b', side: 'right' }, ...glass });
  // West wall: the dog door, a plain hole at the floor.
  addOpeningAt(lid, { x: -h, y: DOG_DOOR.y }, { type: 'passage', width: DOG_DOOR.width, height: DOG_DOOR.height, sill: 0 });
  label(lid, 'Living Room', { x: ROOM.w / 2, y: ROOM.d / 2 }, 'existing', { wallFinish: 'paint', wallColor: OLIVE, floorFinish: 'boards', floorColor: DARK_FLOOR, ceilingFinish: 'paint', ceilingColor: '#f4f3ee' });
  roof(lid, { shape: 'flat', outline: box, ridgeAngle: 0, pitch: 0, overhang: 12 }, '#5b5852', 0);
}

/** Build the living room plan in the store and return it (the store is left holding it). */
export function buildLivingPlan(): Plan {
  store().setPlan(createEmptyPlan('2926 Wesley living room (the shell; openings scaled from photos, not measured)', 'single'));
  const [lid] = firstStructure(getPlan()).levelOrder;
  room(lid);
  // Where to stand: one view per photo, in the photos' order.
  const view = (name: string, at: Vec2, yaw: number) => {
    if (!store().addView({ name, levelId: lid, at, yaw, pitch: -0.05 })) throw new Error(`view ${name} rejected`);
  };
  view('Facing east', { x: 40, y: 80 }, -Math.PI / 2);
  view('Facing south', { x: ROOM.w / 2, y: 20 }, Math.PI);
  view('Facing north', { x: 120, y: ROOM.d - 20 }, 0);
  view('Facing west', { x: ROOM.w - 50, y: 75 }, Math.PI / 2);
  return getPlan();
}

/** The living room plan as the JSON text of docs/examples/living-room.json (stable ids, fixed date). */
export function buildLivingJson(): string {
  return stableIds(buildLivingPlan(), 'plan-living-room');
}

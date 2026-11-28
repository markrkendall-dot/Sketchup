// The kitchen of 2926 Wesley, to be redesigned (docs/examples/kitchen.json): the room as it stands,
// from the five photos in docs/kitchen/photos/, with two draft design options to flip between.
//
// MEASURED by MK (width 15 Nov 2026, the rest 16 Nov 2026; inches, openings inside the trim):
//   - the room: 13 ft wide, 27'6" from the north wall to the fireplace wall, a 9 ft ceiling;
//   - walls through an opening, trim included: outside 8", pantry 6.5" (drawn 6.5" and 5" without the trim);
//   - west wall: the sink window 54.5" x 47", sill 49", starting 16.5" south of the pantry's wall;
//     48" on, the sliding door, 68" x 93"; 45" on, a window 34" x 55", sill 40";
//   - north wall: two windows 19.5" x 52", sill 43", each 23" from its corner (one is the pantry's);
//   - east wall: a window 22.5" square, sill 67.5", about 9 ft from the fireplace wall;
//   - the pantry: its east wall's kitchen face 58.5" from the west wall (97.5" from the east wall),
//     running 34" south from the north wall; its south wall's kitchen face 60" from the north wall;
//     the door, 28" x 81", in the diagonal between them, hinged at the east wall, swinging in;
//   - the west run: 100" long from the pantry's wall, counter 25" deep and 37" high (the north run the same);
//   - the oven tower 34.5" wide; the refrigerator's north side 112" from the north wall; the cooktop
//     from 50.5" to 87" from the north wall, on gas.
//
// SCANNED by MK with a LiDAR room scan of the whole downstairs (27 Nov 2026; the file is not in this
// repository, docs/kitchen/MEASURE.md has what was read from it). It agrees with the tape to about an
// inch along the room (27'5.5" long, the refrigerator's north side at 112.0") and its boxes are good
// to an inch or two, so the tape wins wherever both exist. Taken from the scan:
//   - the refrigerator: 37" wide, 34" deep with its doors, 71" high;
//   - the wall cabinets: from 52" up to their doors' tops at 96", the crown box above to 107"; the
//     one over the hood starts at 77" and the one over the refrigerator at 72";
//   - the oven tower: 26" deep, to 107" with its crown;
//   - the pantry's south wall: 30" from the west wall to the diagonal;
//   - the cart: 30" x 45", its top at 36.5", standing beside the refrigerator;
//   - the east wall's small window: centred 128" from the fireplace wall;
//   - the fireplace wall: a chimney block 72" wide in the middle of the room, 24.5" deep beyond the
//     27'6" line, with a passage 41" wide each side (the steps down to the living room are in them);
//   - the dining end's furniture, for scale.
//
// NOT MEASURED, read off the photos against standard sizes: each cabinet's width within its run; the
// hood; the recessed lights; the passages' height and the fireplace itself.
// The scan reads 161" wide at the dining end against the taped 13 ft at the kitchen end: the room is
// drawn 13 ft throughout until the dining end is taped.
// Not modelled: the open blind corner by the cooktop (drawn as a corner cabinet); the narrow
// pull-out beside the cooktop (drawn as a 9" door); the photo shelves; the ceiling speakers and
// vents; what is beyond the fireplace wall's two openings. The dark floor in the kitchen half is
// paint under a damaged floor: MK wants one wood floor drawn throughout, as it is.
//
// The two options are DRAFTS that exercise the software (same walls and windows; the pantry goes in
// the second): the real designs are to be agreed with MK once the room is measured.
//
// Coordinates: inches, as seen in photo 01 from above: x from the left (west) wall's inside face to
// the right (east), y from the far (north) wall's inside face toward the camera (south). Walls are drawn on centerlines.
import type { Fixture, Id, Phase, Plan, Vec2 } from '../src/model/types';
import { createEmptyPlan } from '../src/model/plan';
import { firstStructure } from '../src/model/structures';
import { getPlan, type NewFixture } from '../src/store/planStore';
import { addOpeningAt, demolish, designOptions, drawWalls, fixture, furnish, label, level, NEW, partition, roof, stableIds, store, win, workIn } from './planLib';

/** The room's inside faces: 13 ft wide, 27'6" to the fireplace wall (both measured). */
export const ROOM = { w: 156, d: 330 };
export const CEILING = 108;
/** The outside walls' thickness (the pantry's partitions are planLib's 5"). */
const TE = 6.5;
/**
 * The pantry's walls, by their kitchen-side faces: the south wall's (y), how far it runs from the
 * west wall before the diagonal (x, scanned), the east wall's (x) and where that wall ends (y).
 */
const PANTRY = { south: 60, run: 30, east: 58.5, end: 34 };
/** Where the west run starts (against the pantry's south wall) and the oven tower's west side (against its east wall). */
const LEFT_START = PANTRY.south;
const TOWER_X0 = PANTRY.east;
const TOWER_W = 34.5;
/** The west run's three cabinets from the pantry: dishwasher, sink base, drawer base (100" in all). */
const WEST = { dishwasher: LEFT_START + 12, sink: LEFT_START + 42, drawers: LEFT_START + 80 };

// Today's finishes, matched to the photos: espresso cabinets, a mottled tan counter (drawn as
// speckled stone: it has no board lines), sage-grey subway tile, pale grey-green walls, a
// mid-brown wood-look plank floor.
const ESPRESSO = '#33211c';
const COUNTER_TAN = '#ad8a5c';
const SAGE_TILE = '#99a092';
const WALL_GREY = '#d4d7ce';
const OAK_FLOOR = '#8c6f50';
/** The outside walls' colour: white, so the window and door reveals read as the white casings (the outside of the house is not modelled). */
const TRIM_WHITE = '#f1efe9';
const CART_OAK = '#c9a36b';
const WHITE = '#f1efe9';

/** The counters are 37" high (measured): a 35.5" cabinet under a 1.5" top. */
const BASE_H = 35.5;
const BASE = { depth: 24, height: BASE_H, elevation: 0 };
/** Wall cabinets from 52" to the crown box at 96" (scanned). */
const UPPER = { depth: 13, height: 44, elevation: 52 };
/** The crown box over the wall cabinets and the oven tower: from 96" to 107" (scanned), a little short of the ceiling. */
const CROWN = { height: 11, elevation: 96 };

/** A fixture against the left wall (facing right), the far wall (facing the camera) or the right wall (facing left), by where its middle is along that wall. */
const onLeft = (y: number): Pick<Fixture, 'origin' | 'direction'> => ({ origin: { x: 0, y }, direction: 0 });
const onFar = (x: number): Pick<Fixture, 'origin' | 'direction'> => ({ origin: { x, y: 0 }, direction: 90 });
const onRight = (y: number): Pick<Fixture, 'origin' | 'direction'> => ({ origin: { x: ROOM.w, y }, direction: 180 });

/** The cooktop's middle (it runs from 50.5" to 87" from the north wall) and the refrigerator (its north side is at 112", measured; its size is scanned). */
const COOKTOP_Y = 68.75;
const FRIDGE = { width: 37, depth: 34, height: 71 };
const FRIDGE_Y = 112 + FRIDGE.width / 2;
/** The oven tower's depth (scanned). */
const TOWER_D = 26;

/**
 * The cooktop wall (photo 04), the same in every layout so far. From the far corner: the corner
 * unit, a drawer bank, the 36" cabinet under the five-burner cooktop, a narrow pull-out, a
 * drawer-over-door base, then the refrigerator standing free at the end. Wall cabinets in one line
 * from the corner to over the refrigerator, under a crown box.
 */
function rightRun(lid: Id, phase: Phase): Id[] {
  const add = (f: Omit<NewFixture, 'phase'>) => fixture(lid, { ...f, phase });
  return [
    add({ kind: 'cornerBase', ...onFar(ROOM.w - 18), width: 36, depth: 36, height: BASE_H, elevation: 0 }),
    add({ kind: 'base', ...onRight(43.375), width: 14.75, ...BASE, drawers: 4 }),
    add({ kind: 'base', ...onRight(COOKTOP_Y), width: 36, ...BASE }),
    add({ kind: 'base', ...onRight(91.25), width: 9, ...BASE }),
    add({ kind: 'base', ...onRight(103.875), width: 16.25, ...BASE }),
    add({ kind: 'cooktop', origin: { x: ROOM.w - 2, y: COOKTOP_Y }, direction: 180, width: 36, depth: 21, height: 1.5, elevation: BASE_H + 1.5 }),
    // The hood's top is the scanned underside of the cabinet over it; its height is read off photo 04.
    add({ kind: 'hood', ...onRight(COOKTOP_Y), width: 36, depth: 20, height: 19, elevation: 58 }),
    // The wall cabinets are on the east wall only, starting at the north wall (MK): no corner unit.
    add({ kind: 'wall', ...onRight(13), width: 26, ...UPPER }),
    add({ kind: 'wall', ...onRight(38.375), width: 24.75, ...UPPER }),
    add({ kind: 'wall', ...onRight(COOKTOP_Y), width: 36, depth: 13, height: 19, elevation: 77 }),
    add({ kind: 'wall', ...onRight(99.375), width: 25.25, ...UPPER }),
    add({ kind: 'wall', ...onRight(FRIDGE_Y), width: FRIDGE.width, depth: 13, height: 24, elevation: 72 }),
    add({ kind: 'fridge', ...onRight(FRIDGE_Y), ...FRIDGE, elevation: 0, fridgeStyle: 'frenchDoor' }),
    add({ kind: 'box', label: 'Crown box', ...onRight(74.5), width: 149, depth: 14, ...CROWN }),
  ];
}

/** The oven tower against the pantry's stub wall, under its crown. */
function tower(lid: Id, phase: Phase): Id[] {
  const at = onFar(TOWER_X0 + TOWER_W / 2);
  return [
    fixture(lid, { kind: 'wallOven', ...at, width: TOWER_W, depth: TOWER_D, height: CROWN.elevation, elevation: 0, phase }),
    fixture(lid, { kind: 'box', label: 'Crown box', ...at, width: TOWER_W, depth: TOWER_D + 1, ...CROWN, phase }),
  ];
}

/** The kitchen as it stands. Returns its fixtures: the cabinets and appliances, the pantry's, and the cart. */
function existingKitchen(lid: Id): { casework: Id[]; pantry: Id[]; cart: Id } {
  const add = (f: Omit<NewFixture, 'phase'>) => fixture(lid, { ...f, phase: 'existing' });
  const farBase = ROOM.w - 36 - (TOWER_X0 + TOWER_W);
  // The west run's tile stops at the window sill (49" less the 37" counter).
  const LOW_TILE = { backsplashHeight: 12 };
  const casework = [
    // The sink wall (photo 05), from the pantry toward the dining side: dishwasher, the sink under the window, a drawer base. The run ends there.
    add({ kind: 'dishwasher', ...onLeft(WEST.dishwasher), width: 24, ...BASE, ...LOW_TILE }),
    add({ kind: 'sink', ...onLeft(WEST.sink), width: 36, ...BASE, ...LOW_TILE }),
    add({ kind: 'base', ...onLeft(WEST.drawers), width: 40, ...BASE, drawers: 2, ...LOW_TILE }),
    // The far wall: the oven tower against the pantry's stub, then a base cabinet under the window to the corner unit.
    ...tower(lid, 'existing'),
    add({ kind: 'base', ...onFar(TOWER_X0 + TOWER_W + farBase / 2), width: farBase, ...BASE }),
    ...rightRun(lid, 'existing'),
  ];
  // Inside the pantry (photo 02): shelves on the left wall over a white counter on a drawer base.
  const pantry = [
    add({ kind: 'base', ...onLeft(13), width: 24, ...BASE, drawers: 3, frontColor: WHITE, counterMaterial: 'laminate', counterColor: '#f3f2ee', backsplash: 'none' }),
    add({ kind: 'shelf', ...onLeft(19), width: 36, depth: 12, height: 50, elevation: 44, shelves: 4, frontColor: WHITE }),
  ];
  // The movable cart, an oak frame under a white top, where the scan found it: beside the refrigerator.
  const cart = add({ kind: 'island', origin: { x: 73, y: 143 }, direction: 90, width: 30, depth: 45, height: 35, elevation: 0, frontColor: CART_OAK, handles: 'none', counterMaterial: 'laminate', counterColor: '#f3f2ee' });
  return { casework, pantry, cart };
}

/** Recessed lights in pairs across the room, and the chandelier over the dining table (photo 03; all guessed). */
function lights(lid: Id): void {
  for (const y of [50, 125, 200]) {
    for (const x of [46, 110]) fixture(lid, { kind: 'recessedLight', origin: { x, y: y - 3 }, direction: 90, width: 6, depth: 6, height: 0.5, elevation: CEILING - 0.5, phase: 'existing' });
  }
  fixture(lid, { kind: 'pendant', origin: { x: ROOM.w / 2, y: 265 }, direction: 90, width: 18, depth: 18, height: CEILING - 68, elevation: 68, phase: 'existing' });
}

/** The dining end and the wall past the refrigerator (photos 03 and 04), placed and sized from the scan: for scale. */
function dining(lid: Id): void {
  // furnish() places proposed furniture; this is what is there today.
  const have = (id: Id) => store().updateFixture(lid, id, { phase: 'existing' });
  have(furnish(lid, 'bookcase', { x: ROOM.w, y: 164 }, 180, { width: 26, height: 76, wood: 'darkLog' }));
  have(furnish(lid, 'dresser', { x: ROOM.w, y: 206 }, 180, { width: 54, height: 33, wood: 'fumedOak' }));
  // On the west wall by the fireplace: a sideboard under the window and a drinks refrigerator.
  have(furnish(lid, 'dresser', { x: 0, y: 308.5 }, 0, { width: 35, height: 35, wood: 'hickory' }));
  fixture(lid, { kind: 'box', label: 'Drinks refrigerator', origin: { x: 0, y: 280 }, direction: 0, width: 22, depth: 24, height: 32, elevation: 0, frontColor: '#26241f', phase: 'existing' });
  have(furnish(lid, 'diningTable', { x: ROOM.w / 2, y: 250 }, 90, { width: 48, depth: 48, wood: 'hickory' }));
  have(furnish(lid, 'diningChair', { x: ROOM.w / 2, y: 230 }, 90));
  have(furnish(lid, 'diningChair', { x: ROOM.w / 2, y: 318 }, 270));
  have(furnish(lid, 'diningChair', { x: ROOM.w / 2 - 44, y: 274 }, 0));
  have(furnish(lid, 'diningChair', { x: ROOM.w / 2 + 44, y: 274 }, 180));
  // The fireplace, in the chimney block's face: the end wall between the two passages is that face (scanned).
  fixture(lid, { kind: 'box', label: 'Fireplace', origin: { x: ROOM.w / 2, y: ROOM.d }, direction: 270, width: 40, depth: 2, height: 34, elevation: 12, frontColor: '#26241f', phase: 'existing' });
}

const mid = (a: Vec2, b: Vec2): Vec2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** The pantry's three partitions as centerline points: from the west wall east, the diagonal, then north to the north wall. */
function pantryWalls(): Vec2[] {
  const t = 2.5;
  return [
    { x: -TE / 2, y: PANTRY.south - t },
    { x: PANTRY.run - t, y: PANTRY.south - t },
    { x: PANTRY.east - t, y: PANTRY.end - t },
    { x: PANTRY.east - t, y: -TE / 2 },
  ];
}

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
  // The pantry in the north-west corner (photo 05): a south wall the west run ends against, a
  // diagonal with the door, and an east wall back to the north wall that the oven tower stands against.
  const [p0, p1, p2, p3] = pantryWalls();
  partition(lid, p0, p1);
  partition(lid, p1, p2);
  partition(lid, p2, p3);
  addOpeningAt(lid, mid(p1, p2), { type: 'door', width: 28, height: 81, into: { x: -1, y: -1 }, leafColor: '#f0eee8' });
  // Windows (they stay; all measured). North wall: the pantry's and the one over the counter, each
  // 23" from its corner. West wall: the slider over the sink, the sliding glass door, a window near
  // the dining end. East wall: a small high one past the refrigerator (its place along the wall is scanned).
  win(lid, { x: 32.75, y: -h }, 19.5, 52, 1, 2, { sill: 43 });
  win(lid, { x: ROOM.w - 32.75, y: -h }, 19.5, 52, 1, 2, { sill: 43 });
  win(lid, { x: -h, y: 103.75 }, 54.5, 47, 1, 1, { sill: 49, sashes: 2 });
  addOpeningAt(lid, { x: -h, y: 213 }, { type: 'door', width: 68, height: 93, sliding: true });
  win(lid, { x: -h, y: 309 }, 34, 55, 1, 2, { sill: 40 });
  win(lid, { x: ROOM.w + h, y: ROOM.d - 128 }, 22.5, 22.5, 1, 1, { sill: 67.5 });
  // The fireplace wall at the dining end: the chimney block, 72" wide, with a passage each side of
  // it (41" in the scan, drawn 40" to leave the corners; their height is read off photo 03).
  for (const x of [21, ROOM.w - 21]) addOpeningAt(lid, { x, y: ROOM.d + h }, { type: 'passage', width: 40, height: 92, sill: 0 });
  const finishes = { wallFinish: 'paint', wallColor: WALL_GREY, floorFinish: 'boards', floorColor: OAK_FLOOR, ceilingFinish: 'paint', ceilingColor: '#f4f3ee' } as const;
  label(lid, 'Kitchen', { x: ROOM.w / 2, y: 200 }, 'existing', finishes);
  label(lid, 'Pantry', { x: 12, y: 12 }, 'existing', finishes);
  roof(lid, { shape: 'flat', outline: box, ridgeAngle: 0, pitch: 0, overhang: 12 }, '#5b5852', 0);
  // Today's finishes: espresso slab fronts with bar pulls, a mottled tan counter, sage-grey tile.
  store().updateFinishes(lid, {
    cabinetColor: ESPRESSO,
    frontStyle: 'slab',
    handles: 'bar',
    handleFinish: 'steel',
    counterMaterial: 'stoneSpeckled',
    counterColor: COUNTER_TAN,
    backsplash: 'toWall',
    backsplashFinish: 'tile',
    backsplashColor: SAGE_TILE,
  });
}

const underCabinetLights = (lid: Id): void => {
  for (const y of [38, 99]) fixture(lid, { kind: 'underCabinetLight', origin: { x: ROOM.w - 4, y }, direction: 180, width: 18, depth: 2, height: 0.75, elevation: UPPER.elevation - 0.75, phase: NEW });
};

/** Draft A: today's layout rebuilt in light finishes, with lights under the wall cabinets. */
function draftA(lid: Id, option: Id, old: { casework: Id[] }): void {
  workIn(option);
  demolish(lid, { fixtures: old.casework });
  const add = (f: Omit<NewFixture, 'phase'>) => fixture(lid, { ...f, phase: NEW });
  const farBase = ROOM.w - 36 - (TOWER_X0 + TOWER_W);
  add({ kind: 'dishwasher', ...onLeft(WEST.dishwasher), width: 24, ...BASE, applianceFinish: 'panel' });
  add({ kind: 'sink', ...onLeft(WEST.sink), width: 36, ...BASE });
  add({ kind: 'base', ...onLeft(WEST.drawers), width: 40, ...BASE, drawers: 3 });
  tower(lid, NEW);
  add({ kind: 'base', ...onFar(TOWER_X0 + TOWER_W + farBase / 2), width: farBase, ...BASE });
  rightRun(lid, NEW);
  underCabinetLights(lid);
  store().updateOptionFinishes(lid, option, {
    cabinetColor: WHITE,
    frontStyle: 'panel',
    handles: 'bar',
    handleFinish: 'black',
    counterMaterial: 'stoneVeined',
    counterColor: '#edece7',
    backsplash: 'toWall',
    backsplashFinish: 'tile',
    backsplashColor: '#f5f3ee',
  });
}

/** Draft B: the pantry out, tall storage and the ovens on the far wall, a fixed island with two stools and pendants. */
function draftB(lid: Id, option: Id, old: { casework: Id[]; pantry: Id[]; cart: Id }): void {
  workIn(option);
  const [p0, p1, p2, p3] = pantryWalls();
  demolish(lid, {
    fixtures: [...old.casework, ...old.pantry, old.cart],
    walls: [mid(p0, p1), mid(p1, p2), mid(p2, p3)],
    rooms: ['Pantry'],
  });
  const add = (f: Omit<NewFixture, 'phase'>) => fixture(lid, { ...f, phase: NEW });
  // The north wall, west to east: the corner unit under the old pantry's window, a narrow base, a
  // tall pantry cabinet (clear of that window), the oven tower, drawers to the north-east corner unit.
  add({ kind: 'cornerBase', ...onFar(18), width: 36, depth: 36, height: BASE_H, elevation: 0, corner: 'right' });
  add({ kind: 'base', ...onFar(41), width: 10, ...BASE });
  add({ kind: 'tall', ...onFar(58), width: 24, depth: 24, height: 96, elevation: 0 });
  add({ kind: 'wallOven', ...onFar(85), width: 30, depth: 25, height: 96, elevation: 0 });
  add({ kind: 'base', ...onFar(110), width: 20, ...BASE, drawers: 3 });
  // The west run now reaches the north-west corner; the sink stays under its window.
  add({ kind: 'base', ...onLeft(48), width: 24, ...BASE, drawers: 3 });
  add({ kind: 'dishwasher', ...onLeft(WEST.dishwasher), width: 24, ...BASE, applianceFinish: 'panel' });
  add({ kind: 'sink', ...onLeft(WEST.sink), width: 36, ...BASE });
  add({ kind: 'base', ...onLeft(WEST.drawers), width: 40, ...BASE });
  rightRun(lid, NEW);
  // The island: 36" x 66" (35" aisles each side) with a 12" overhang at the dining end for two stools.
  add({ kind: 'island', origin: { x: ROOM.w / 2, y: 86 }, direction: 90, width: 36, depth: 66, height: BASE_H, elevation: 0, counterOverhang: { front: 12, back: 1, left: 1, right: 1 } });
  for (const x of [ROOM.w / 2 - 10, ROOM.w / 2 + 10]) {
    const id = furnish(lid, 'stool', { x, y: 181 }, 270);
    store().updateFixture(lid, id, { phase: NEW });
  }
  for (const y of [104, 136]) add({ kind: 'pendant', origin: { x: ROOM.w / 2, y: y - 5 }, direction: 90, width: 10, depth: 10, height: CEILING - 70, elevation: 70, applianceFinish: 'black' });
  underCabinetLights(lid);
  store().updateOptionFinishes(lid, option, {
    cabinetColor: '#34493f',
    frontStyle: 'panel',
    handles: 'knob',
    handleFinish: 'brass',
    counterMaterial: 'stoneSpeckled',
    counterColor: '#dad7d0',
    backsplash: 'toWall',
    backsplashFinish: 'tile',
    backsplashColor: '#f5f3ee',
  });
}

/** Build the kitchen plan in the store and return it (the store is left holding it). */
export function buildKitchenPlan(): Plan {
  store().setPlan(createEmptyPlan('2926 Wesley kitchen (measured; the designs are drafts)', 'single'));
  const [lid] = firstStructure(getPlan()).levelOrder;
  room(lid);
  const old = existingKitchen(lid);
  lights(lid);
  dining(lid);
  const [a, b] = designOptions(['Draft A: same layout, light finishes', 'Draft B: pantry out, island']);
  draftA(lid, a, old);
  draftB(lid, b, old);
  workIn(a);
  // Where to stand: one view per photo, in the photos' order (the viewer opens on the first).
  const view = (name: string, at: Vec2, yaw: number, pitch = -0.1) => {
    if (!store().addView({ name, levelId: lid, at, yaw, pitch })) throw new Error(`view ${name} rejected`);
  };
  view('From the dining side', { x: ROOM.w / 2, y: 226 }, 0);
  // Doors are drawn shut, so photo 02's look inside is from the pantry door's outside here.
  view('The pantry door', { x: 50, y: 84 }, Math.PI / 4, -0.05);
  view('Toward the dining end', { x: 100, y: 40 }, Math.PI);
  view('The cooktop wall', { x: 42, y: 86 }, -Math.PI / 2, -0.05);
  view('The sink wall', { x: 118, y: 104 }, Math.PI / 2, -0.05);
  if (Object.keys(level(lid).fixtures).length === 0) throw new Error('the kitchen has no fixtures');
  return getPlan();
}

/** The kitchen plan as the JSON text of docs/examples/kitchen.json (stable ids, fixed date). */
export function buildKitchenJson(): string {
  return stableIds(buildKitchenPlan(), 'plan-kitchen');
}

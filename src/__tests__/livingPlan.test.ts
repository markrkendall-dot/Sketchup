import { describe, expect, it } from 'vitest';
import { BEYOND, buildLivingJson, CEILING, EAST_WINDOWS, ENTRANCE, ROOM, SOUTH_WINDOWS, WINDOW } from '../../scripts/living-plan';
import living from '../../docs/examples/living-room.json';
import { getIssues } from '../derive/checks';
import { getLevelElevations } from '../derive/levels';
import { viewPlanOf } from '../derive/optionView';
import { getFaces } from '../derive/rooms';
import { fixtureOutline } from '../derive/casework';
import { migrate } from '../model/plan';
import { firstStructure } from '../model/structures';
import type { Opening, Plan } from '../model/types';
import { blockedAt, walkWorld } from '../view3d/walk';

const plan: Plan = migrate(living);
const [lid] = firstStructure(plan).levelOrder;
const lvl = plan.levels[lid];

/** Which of the living room's walls an opening is in (centerlines 3.25" outside the faces at x 0..w, y 0..d); the room beyond's are 'beyond'. */
function side(o: Opening): 'north' | 'south' | 'east' | 'west' | 'beyond' {
  const w = lvl.walls[o.wallId];
  const [a, b] = [lvl.nodes[w.a], lvl.nodes[w.b]];
  if (a.y === b.y) return a.y === -3.25 ? 'north' : a.y === ROOM.d + 3.25 ? 'south' : 'beyond';
  if (Math.min(a.y, b.y) < -3.25) return 'beyond';
  return a.x === -3.25 ? 'west' : 'east';
}
/** An opening's centre along its wall, from the room's west or north inside face. */
function along(o: Opening): number {
  const w = lvl.walls[o.wallId];
  const [a, b] = [lvl.nodes[w.a], lvl.nodes[w.b]];
  const t = o.offset / Math.hypot(b.x - a.x, b.y - a.y);
  return a.y === b.y ? a.x + (b.x - a.x) * t : a.y + (b.y - a.y) * t;
}
const openings = Object.values(lvl.openings);

describe('docs/examples/living-room.json', () => {
  it('is what scripts/build-example.ts writes (run npm run build:example after changing the script)', () => {
    expect(JSON.parse(buildLivingJson())).toEqual(living);
  });

  it('loads through migrate() byte for byte, and building it twice gives the same text', () => {
    expect(JSON.stringify(plan, null, 2) + '\n').toBe(buildLivingJson());
    expect(buildLivingJson()).toBe(buildLivingJson());
  });

  it('is one room 19 ft by 11 ft 5 in, face to face', () => {
    expect(plan.id).toBe('plan-living-room');
    expect(lvl.wallHeight).toBe(CEILING);
    expect([ROOM.w, ROOM.d]).toEqual([228, 137]);
    const face = getFaces(lvl, 'existing').faces.find((x) => x.roomId && lvl.rooms[x.roomId].name === 'Living Room')!;
    const xs = face.netPolygon.map((p) => p.x);
    const ys = face.netPolygon.map((p) => p.y);
    expect([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map((v) => Math.round(v))).toEqual([0, ROOM.w, 0, ROOM.d]);
  });

  it('has six south windows, three east windows, the glass doors and outside door on the north wall, and the dog door', () => {
    const windows = openings.filter((o) => o.type === 'window' && side(o) !== 'beyond');
    expect(windows.filter((o) => side(o) === 'south')).toHaveLength(SOUTH_WINDOWS.length);
    expect(windows.filter((o) => side(o) === 'east')).toHaveLength(EAST_WINDOWS.length);
    expect(windows).toHaveLength(9);
    // Measured: a 10'5.5" ceiling, the sill 7'4" under it, the opening 5'10" x 23".
    expect([CEILING, WINDOW.sill, WINDOW.height, WINDOW.width]).toEqual([125.5, 37.5, 70, 23]);
    expect(windows.every((o) => o.sill === 37.5 && o.height === 70 && o.width === 23)).toBe(true);
    // The south windows are two groups of three, mirrored about the middle of the wall; the east three are centred.
    const mids = (s: 'south' | 'east') => windows.filter((o) => side(o) === s).map(along).sort((p, q) => p - q);
    expect(mids('south').map((x, i, all) => x + all[5 - i])).toEqual(Array(6).fill(ROOM.w));
    expect(mids('south')[3] - mids('south')[2]).toBeGreaterThan(mids('south')[1] - mids('south')[0]);
    expect(mids('east')[1]).toBe(ROOM.d / 2);
    // North wall: the pair of glass doors in the west half, the single outside door in the east
    // half, hinged on its east jamb; both swing into the room.
    const north = openings.filter((o) => side(o) === 'north').sort((p, q) => along(p) - along(q));
    // The French door's opening is 5'4" x 8 ft (measured).
    expect([north[0].width, north[0].height]).toEqual([64, 96]);
    expect(ENTRANCE.width).toBe(64);
    expect(north.map((o) => [o.type, o.sashes ?? 1, o.swing])).toEqual([
      ['door', 2, { hinge: 'a', side: 'right' }],
      ['door', 1, { hinge: 'b', side: 'right' }],
    ]);
    expect(along(north[0])).toBeLessThan(ROOM.w / 2);
    expect(along(north[1])).toBeGreaterThan(ROOM.w / 2);
    expect(north[0].width).toBeGreaterThan(north[1].width);
    // West wall: nothing but the dog door, 2 ft x 3 ft at the floor, in the south half.
    const west = openings.filter((o) => side(o) === 'west');
    expect(west.map((o) => [o.type, o.width, o.height, o.sill])).toEqual([['passage', 24, 36, 0]]);
    expect(along(west[0])).toBeGreaterThan(ROOM.d / 2);
  });

  it('no two openings on a wall overlap, trim included, and none runs past a corner', () => {
    for (const s of ['north', 'south', 'east', 'west'] as const) {
      const length = s === 'north' || s === 'south' ? ROOM.w : ROOM.d;
      const spans = openings
        .filter((o) => side(o) === s)
        .map((o) => {
          const trim = o.type === 'passage' ? 0 : (o.trim ?? 4);
          return [along(o) - o.width / 2 - trim, along(o) + o.width / 2 + trim];
        })
        .sort((p, q) => p[0] - q[0]);
      for (let i = 0; i < spans.length; i++) {
        expect(spans[i][0], `${s} ${i}`).toBeGreaterThanOrEqual(0);
        expect(spans[i][1], `${s} ${i}`).toBeLessThanOrEqual(length);
        if (i > 0) expect(spans[i][0], `${s} ${i}`).toBeGreaterThanOrEqual(spans[i - 1][1]);
      }
    }
  });

  it('has the room beyond the French doors for continuity: a rough shell with block furniture', () => {
    const face = getFaces(lvl, 'existing').faces.find((x) => x.roomId && lvl.rooms[x.roomId].name.startsWith('Family room'))!;
    const xs = face.netPolygon.map((p) => p.x);
    const ys = face.netPolygon.map((p) => p.y);
    expect([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map((v) => Math.round(v * 10) / 10)).toEqual([0, BEYOND.w, BEYOND.y, -6.5]);
    // Everything in it is a plain block, and nothing stands in the living room itself.
    const fixtures = Object.values(lvl.fixtures).filter((f) => f.phase === 'existing');
    expect(fixtures.length).toBeGreaterThan(0);
    expect(fixtures.every((f) => f.kind === 'box' && f.origin.y < 0)).toBe(true);
  });

  it('has two draft layouts: a U of three sectional runs facing the north wall, an L of two facing the west wall', () => {
    expect(plan.options.map((o) => o.id)).toEqual(['option-a', 'option-b']);
    const [a, b] = plan.options.map((o) => viewPlanOf(plan, o.id).levels[lid]);
    const fresh = (l: typeof lvl) => Object.values(l.fixtures).filter((f) => f.phase === 'new');
    const runs = (l: typeof lvl) => fresh(l).filter((f) => f.piece === 'sectional');
    expect([runs(a).length, runs(b).length]).toEqual([3, 2]);
    // Everything new stands inside the room's faces, and the TV is on the north wall in A, the west wall in B.
    for (const l of [a, b]) for (const f of fresh(l)) for (const p of fixtureOutline(f)) expect(p.x > -0.01 && p.x < ROOM.w + 0.01 && p.y > -0.01 && p.y < ROOM.d + 0.01, `${f.label ?? f.piece}`).toBe(true);
    const tv = (l: typeof lvl) => fresh(l).find((f) => f.label === 'TV')!.origin;
    expect([tv(a).y, tv(b).x]).toEqual([0, 0]);
    // The doors' swings (32" into the room at the north-west and north-east corners) and the dog door's corner stay clear of everything but rugs.
    const clear = (l: typeof lvl, x0: number, x1: number, y0: number, y1: number) =>
      fresh(l).filter((f) => f.piece !== 'rug').every((f) => {
        const o = fixtureOutline(f);
        return Math.max(...o.map((p) => p.x)) <= x0 || Math.min(...o.map((p) => p.x)) >= x1 || Math.max(...o.map((p) => p.y)) <= y0 || Math.min(...o.map((p) => p.y)) >= y1 || f.elevation >= 60;
      });
    for (const l of [a, b]) {
      expect(clear(l, 6, 70, 0, 34)).toBe(true);
      expect(clear(l, 191, 224, 0, 34)).toBe(true);
      expect(clear(l, 0, 16, 101, 129)).toBe(true);
      // The way along the north wall from door to door: 3 ft clear of the seating.
      expect(runs(l).every((f) => Math.min(...fixtureOutline(f).map((p) => p.y)) >= 46)).toBe(true);
    }
  });

  it('every saved view stands on open floor in both drafts, and the checks find no error', () => {
    expect(plan.views?.map((v) => v.name)).toEqual(['Facing east', 'Facing south', 'Facing north', 'Facing west', 'Through the French doors']);
    for (const o of plan.options) {
      const p = viewPlanOf(plan, o.id);
      for (const vm of ['existing', 'proposed'] as const) {
        const world = walkWorld(p, vm, [lid], true);
        for (const v of plan.views!) expect(blockedAt(world, v.at, getLevelElevations(p)[lid].floorTop), `${v.name} in ${o.id} ${vm}`).toBe(false);
      }
      expect(getIssues(p).filter((i) => i.severity === 'error')).toEqual([]);
    }
  });
});

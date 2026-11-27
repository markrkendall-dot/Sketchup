import { describe, expect, it } from 'vitest';
import { buildLivingJson, CEILING, EAST_WINDOWS, ROOM, SOUTH_WINDOWS, WINDOW } from '../../scripts/living-plan';
import living from '../../docs/examples/living-room.json';
import { getIssues } from '../derive/checks';
import { getLevelElevations } from '../derive/levels';
import { getFaces } from '../derive/rooms';
import { migrate } from '../model/plan';
import { firstStructure } from '../model/structures';
import type { Opening, Plan } from '../model/types';
import { blockedAt, walkWorld } from '../view3d/walk';

const plan: Plan = migrate(living);
const [lid] = firstStructure(plan).levelOrder;
const lvl = plan.levels[lid];

/** Which wall an opening is in, by the wall's two ends (inside faces at x 0..w, y 0..d). */
function side(o: Opening): 'north' | 'south' | 'east' | 'west' {
  const w = lvl.walls[o.wallId];
  const [a, b] = [lvl.nodes[w.a], lvl.nodes[w.b]];
  if (a.y === b.y) return a.y < 0 ? 'north' : 'south';
  return a.x < 0 ? 'west' : 'east';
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
    const windows = openings.filter((o) => o.type === 'window');
    expect(windows.filter((o) => side(o) === 'south')).toHaveLength(SOUTH_WINDOWS.length);
    expect(windows.filter((o) => side(o) === 'east')).toHaveLength(EAST_WINDOWS.length);
    expect(windows).toHaveLength(9);
    // Measured: a 10'5.5" ceiling, the sill 7'4" under it, the opening 5'10" high.
    expect([CEILING, WINDOW.sill, WINDOW.height]).toEqual([125.5, 37.5, 70]);
    expect(windows.every((o) => o.sill === 37.5 && o.height === 70)).toBe(true);
    // The south windows are two groups of three, mirrored about the middle of the wall; the east three are centred.
    const mids = (s: 'south' | 'east') => windows.filter((o) => side(o) === s).map(along).sort((p, q) => p - q);
    expect(mids('south').map((x, i, all) => x + all[5 - i])).toEqual(Array(6).fill(ROOM.w));
    expect(mids('south')[3] - mids('south')[2]).toBeGreaterThan(mids('south')[1] - mids('south')[0]);
    expect(mids('east')[1]).toBe(ROOM.d / 2);
    // North wall: the pair of glass doors in the west half, the single outside door in the east
    // half, hinged on its east jamb; both swing into the room.
    const north = openings.filter((o) => side(o) === 'north').sort((p, q) => along(p) - along(q));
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

  it('every saved view stands on open floor, and the checks find no error', () => {
    const world = walkWorld(plan, 'existing', [lid], true);
    expect(plan.views?.map((v) => v.name)).toEqual(['Facing east', 'Facing south', 'Facing north', 'Facing west']);
    for (const v of plan.views!) expect(blockedAt(world, v.at, getLevelElevations(plan)[lid].floorTop), v.name).toBe(false);
    expect(getIssues(plan).filter((i) => i.severity === 'error')).toEqual([]);
  });
});

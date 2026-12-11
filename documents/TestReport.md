# Test Report - Metamorphic and Mutation Testing
CS4900 Final Submission Part 2 Due december 11th

# Metamorphic Testing

## Metamorphic Relation 1: Path Reversal
Unit Used: `positionAlong(path, fraction)` in `src/simulation/RouteMath.ts`

`positionAlong` animates a crew truck along its route (FR-5C). It returns the `[lat, lng]` point that is `fraction` (0 to 1) of the way along the path's total length. It adds up the great-circle length of each segment with `distanceMeters`, finds the segment where that distance falls, and interpolates linearly within that segment.

**Relation (path reversal):** for any path with at least two distinct points and any `0 < f < 1`,

```
positionAlong(path, f) = positionAlong(reverse(path), 1 - f)
```

The point `f` of the way from the start of a route is the same point as `1 - f` of the way from its end. This follows from how the function works:

- `distanceMeters` (haversine) is symmetric, so reversing the path only reverses the order of the segment lengths. The total length stays the same.
- In the reversed path, a distance of `(1 - f) * total` lands on the same segment, counted from the other end. Inside that segment the local fraction becomes `1 - t`, and `lat2 + (lat1 - lat2)(1 - t) = lat1 + (lat2 - lat1)t`, so the interpolation gives the same coordinates. Longitude works the same way.

This relation is useful because neither test needs a hand-worked expected point. On diagonal routes made of segments with unequal great-circle lengths, the exact point is hard to work out by hand. The relation still has to hold, though. The source and follow-up outputs are compared to 6 decimal places (`toBeCloseTo(…, 6)`), which allows for floating-point rounding.

### Test Case 1:
A two-segment path: east along latitude 44, then north along longitude -84. The source point is on the first segment, and the follow-up point is on the last segment of the reversed path.

| | Path | Fraction | Output `[lat, lng]` |
|---|---|---|---|
| Source | `[[44, -85], [44, -84], [45, -84]]` | 0.25 | `[44.000000, -84.402457]` |
| Follow-up | `[[45, -84], [44, -84], [44, -85]]` (reversed) | 0.75 | `[44.000000, -84.402457]` |

Expected: the two outputs are equal to 6 decimal places.

### Test Case 2:
An irregular path with three diagonal segments of unequal length, which is closer to a real road route. The source fraction falls in a later segment. Both latitude and longitude change in every segment, so the interpolation is checked in both coordinates.

| | Path | Fraction | Output `[lat, lng]` |
|---|---|---|---|
| Source | `[[42.3, -83.0], [42.9, -84.6], [43.6, -84.2], [44.8, -85.6]]` | 0.7 | `[43.961345, -84.621569]` |
| Follow-up | `[[44.8, -85.6], [43.6, -84.2], [42.9, -84.6], [42.3, -83.0]]` (reversed) | 0.3 | `[43.961345, -84.621569]` |

Expected: the two outputs are equal to 6 decimal places.

As a check that the relation can actually detect a fault, the follow-up fraction was temporarily changed from `1 - fraction` to `fraction`. Both tests then failed. The change was reverted afterwards.

### Test Script
From `src/tests/RouteMath.test.ts`:

```ts
describe("positionAlong metamorphic relation: path reversal", () => {
    // MR: the point at fraction f from the start is the point at 1 - f from the end
    function expectSamePoint(actual: LatLngTuple, expected: LatLngTuple) {
        expect(actual[0]).toBeCloseTo(expected[0], 6);
        expect(actual[1]).toBeCloseTo(expected[1], 6);
    }

    test("MT-1: reversing a two-segment path and using 1 - f gives the same point", () => {
        const source: LatLngTuple[] = [[44, -85], [44, -84], [45, -84]];
        const fraction = 0.25;
        const followUp = [...source].reverse();

        expectSamePoint(positionAlong(followUp, 1 - fraction), positionAlong(source, fraction));
    });

    test("MT-2: reversing an irregular diagonal path and using 1 - f gives the same point", () => {
        const source: LatLngTuple[] = [[42.3, -83.0], [42.9, -84.6], [43.6, -84.2], [44.8, -85.6]];
        const fraction = 0.7;
        const followUp = [...source].reverse();

        expectSamePoint(positionAlong(followUp, 1 - fraction), positionAlong(source, fraction));
    });
});
```

## Metamorphic Relation 2: Longitude Shift
Unit Used: `positionAlong(path, fraction)` in `src/simulation/RouteMath.ts`

**Relation (longitude shift):** let `shift(path, k)` add `k` degrees to every longitude in the path. Then for any `0 < f < 1`,

```
positionAlong(shift(path, k), f) = positionAlong(path, f) + [0, k]
```

Moving the whole route east or west by `k` degrees moves the returned point by exactly `k` degrees of longitude, and its latitude stays the same. This follows from how the function works:

- `distanceMeters` (haversine) only uses the two latitudes and the *difference* in longitude, `dLng = b[1] - a[1]`. Shifting every longitude by `k` changes neither, so every segment length and the total length stay the same.
- With the same lengths, the loop stops on the same segment with the same local fraction `t`. The latitude `lat1 + (lat2 - lat1)t` doesn't change, and the longitude `(lng1 + k) + ((lng2 + k) - (lng1 + k))t = lng1 + (lng2 - lng1)t + k` gains exactly `k`.

Relation 1 relies on `distanceMeters` giving the same answer in both directions. This relation tests something different: that `distanceMeters` ignores where the route is, east to west. It wouldn't hold for a latitude shift, because the `cos(lat)` terms in the haversine formula change the segment lengths as a route moves north or south. As with Relation 1, the outputs are compared to 6 decimal places.

### Test Case 1:
The same two-segment path as before (east along latitude 44, then north along longitude -84), shifted 2 degrees east. With `f = 0.4`, the point is on the first segment.

| | Path | Fraction | Shift `k` | Output `[lat, lng]` |
|---|---|---|---|---|
| Source | `[[44, -85], [44, -84], [45, -84]]` | 0.4 | - | `[44.000000, -84.043931]` |
| Follow-up | `[[44, -83], [44, -82], [45, -82]]` | 0.4 | 2 | `[44.000000, -82.043931]` |

Expected: the latitudes are equal, and the follow-up longitude = source longitude + k, to 6 decimal places.

### Test Case 2:
The irregular path with three diagonal segments, shifted 1.5 degrees west (a negative `k`). Both coordinates change within every segment, so this checks that the shift carries through the interpolation for both latitude and longitude.

| | Path | Fraction | Shift `k` | Output `[lat, lng]` |
|---|---|---|---|---|
| Source | `[[42.3, -83.0], [42.9, -84.6], [43.6, -84.2], [44.8, -85.6]]` | 0.7 | - | `[43.961345, -84.621569]` |
| Follow-up | `[[42.3, -84.5], [42.9, -86.1], [43.6, -85.7], [44.8, -87.1]]` | 0.7 | -1.5 | `[43.961345, -86.121569]` |

Expected: the latitudes are equal, and the follow-up longitude = source longitude + k, to 6 decimal places.

As a check that the relation can actually detect a fault, the `+ k` was temporarily removed from the longitude assertions. Both tests then failed. The change was reverted afterwards.

### Test Script
From `src/tests/RouteMath.test.ts`:

```ts
describe("positionAlong metamorphic relation: longitude shift", () => {
    // MR: shifting every longitude by k shifts the result's longitude by k and leaves latitude unchanged
    function shiftLongitude(path: LatLngTuple[], k: number): LatLngTuple[] {
        return path.map(([lat, lng]) => [lat, lng + k] as LatLngTuple);
    }

    test("MT-3: shifting a two-segment path east by 2 degrees shifts the point east by 2 degrees", () => {
        const source: LatLngTuple[] = [[44, -85], [44, -84], [45, -84]];
        const fraction = 0.4;
        const k = 2;

        const sourcePoint = positionAlong(source, fraction);
        const followUpPoint = positionAlong(shiftLongitude(source, k), fraction);

        expect(followUpPoint[0]).toBeCloseTo(sourcePoint[0], 6);
        expect(followUpPoint[1]).toBeCloseTo(sourcePoint[1] + k, 6);
    });

    test("MT-4: shifting an irregular diagonal path west by 1.5 degrees shifts the point west by 1.5 degrees", () => {
        const source: LatLngTuple[] = [[42.3, -83.0], [42.9, -84.6], [43.6, -84.2], [44.8, -85.6]];
        const fraction = 0.7;
        const k = -1.5;

        const sourcePoint = positionAlong(source, fraction);
        const followUpPoint = positionAlong(shiftLongitude(source, k), fraction);

        expect(followUpPoint[0]).toBeCloseTo(sourcePoint[0], 6);
        expect(followUpPoint[1]).toBeCloseTo(sourcePoint[1] + k, 6);
    });
});
```

# Mutation Testing

## Operators and Mutants
# Test Report - Metamorphic and Mutation Testing
CS4900 Final Submission Part 2 Due december 11th

# Metamorphic Testing

## Metamorphic Relation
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

Run with:

```
npx jest src/tests/RouteMath.test.ts
```

Output:

```
Test Suites: 1 passed, 1 total
Tests:       12 passed, 12 total
Snapshots:   0 total
Ran all test suites matching src/tests/RouteMath.test.ts.
```

# Mutation Testing

## Operators and Mutants
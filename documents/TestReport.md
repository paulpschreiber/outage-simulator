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

## Mutation Testing

**Unit Tested:** `MainStormGenerator.generateStorms()` in `src/simulation/MainStormGenerator.ts`

Mutation testing was performed to evaluate whether our existing test cases could detect faults introduced into the storm-generation logic. Seven mutants were created using three mutation operators: Relational Operator Replacement (ROR), Logical Operator Replacement (LOR), and Conditional Negation (CNI).

Each mutant was stored as a separate TypeScript file in `src/tests/mutants/`, preserving the original implementation. The import in `MainStormGenerator.test.ts` was temporarily changed to point to each mutant, and all 10 available Jest tests were executed.

A mutant is considered killed when at least one test case produces a different observable result from the original program. In our Jest tests, this was identified by an assertion failing against the mutant when that same assertion passed against the original implementation.

### Test Cases Used

All seven mutants were evaluated using the same 10 existing Jest test cases from `src/tests/MainStormGenerator.test.ts`. TC-1 through TC-8 test decision coverage, while TC-9 and TC-10 verify storm-generation behavior.

| Test Case | Description |
|---|---|
| TC-1 | Verifies that the `for` loop executes when a storm is provided. |
| TC-2 | Verifies that the `for` loop is skipped when the storm array is empty. |
| TC-3 | Verifies that popup outages are excluded from triggering new storms. |
| TC-4 | Verifies that a regular storm can trigger a new storm when the restoration condition is met. |
| TC-5 | Verifies that reaching exactly 75% restoration triggers a new storm. |
| TC-6 | Verifies that restoration below 75% does not trigger a new storm. |
| TC-7 | Verifies that the `while` loop executes when spawning conditions are satisfied. |
| TC-8 | Verifies that the `while` loop is skipped when no new storm should be generated. |
| TC-9 | Verifies that no more than four storms are generated per call and remaining spawn requests are queued. |
| TC-10 | Verifies that storm templates are reused after the entire storm pool has been exhausted. |


### Mutation Operator 1: Relational Operator Replacement (ROR)

This operator replaces a relational comparison with a different comparison operator, potentially changing when a condition evaluates to true.

Three mutants were created:

| Mutant | Original Code | Mutated Code |
|---|---|---|
| M1 | `percentRestored >= 0.75` | `percentRestored > 0.75` |
| M2 | `percentRestored >= 0.75` | `percentRestored < 0.75` |
| M3 | `activeMainStorms < this.maxActiveStorms` | `activeMainStorms <= this.maxActiveStorms` |

**Results:**

- **M1:** Killed by TC-5. At exactly 75% restoration, the mutant failed to generate the expected storm.
- **M2:** Killed by TC-4, TC-5, TC-6, TC-7, TC-8, TC-9, and TC-10. Reversing the restoration comparison caused storms to trigger below 75% instead of at or above 75%.
- **M3:** Killed by TC-9. The mutant generated five storms instead of the maximum permitted four.

All three ROR mutants were killed.

### Mutation Operator 2: Logical Operator Replacement (LOR)

This operator changes a logical operator, such as replacing AND (`&&`) with OR (`||`). This can allow a condition to evaluate to true when it should be false.

Two mutants were created:

| Mutant | Original Code | Mutation |
|---|---|---|
| M4 | `percentRestored >= 0.75 && !triggeredStorms.has(...)` | Replace `&&` with `\|\|` |
| M5 | `pendingSpawns > 0 && activeMainStorms < maxActiveStorms` | Replace the first `&&` with `\|\|` |

**Results:**

- **M4:** Killed by TC-6 and TC-8. The mutant generated storms below the required 75% restoration threshold because the storm had not previously triggered.
- **M5:** Killed by TC-2, TC-3, TC-4, TC-5, TC-6, TC-7, TC-8, and TC-9. The mutant allowed storm generation without pending spawn requests and could violate the active-storm limit.

Both LOR mutants were killed.

### Mutation Operator 3: Conditional Negation (CNI)

This operator reverses the truth value of a condition by adding or removing a logical NOT (`!`).

Two mutants were created:

| Mutant | Original Code | Mutated Code |
|---|---|---|
| M6 | `if (storm.isPopupOutage)` | `if (!storm.isPopupOutage)` |
| M7 | `!this.triggeredStorms.has(storm.name)` | `this.triggeredStorms.has(storm.name)` |

**Results:**

- **M6:** Killed by TC-3, TC-4, TC-5, TC-7, TC-9, and TC-10. The mutant skipped main storms while incorrectly allowing popup outages to trigger storm generation.
- **M7:** Killed by TC-4, TC-5, TC-7, TC-9, and TC-10. The mutant prevented newly encountered storms from triggering because their names were not already present in the triggered-storm set.

Both CNI mutants were killed.

### Test Execution Results

All 10 available test cases were executed against each mutant. TC-1 through TC-8 are the original decision-coverage tests. TC-9 verifies the four-storm limit and queued spawning, while TC-10 verifies storm-pool template reuse.

**K = Test killed the mutant (failed)**

**P = Test passed against the mutant**

| Mutant | TC-1 | TC-2 | TC-3 | TC-4 | TC-5 | TC-6 | TC-7 | TC-8 | TC-9 | TC-10 |
|---|---|---|---|---|---|---|---|---|---|---|
| M1 | P | P | P | P | K | P | P | P | P | P |
| M2 | P | P | P | K | K | K | K | K | K | K |
| M3 | P | P | P | P | P | P | P | P | K | P |
| M4 | P | P | P | P | P | K | P | K | P | P |
| M5 | P | K | K | K | K | K | K | K | K | P |
| M6 | P | P | K | K | K | P | K | P | K | K |
| M7 | P | P | P | K | K | P | K | P | K | K |

### Mutation Testing Summary

| Mutation Operator | Mutants Generated | Mutants Killed | Mutants Survived |
|---|---|---|---|
| Relational Operator Replacement (ROR) | 3 | 3 | 0 |
| Logical Operator Replacement (LOR) | 2 | 2 | 0 |
| Conditional Negation (CNI) | 2 | 2 | 0 |
| **Total** | **7** | **7** | **0** |

The mutation score is calculated as:

**Mutation Score = (Killed Mutants / Total Non-Equivalent Mutants) × 100**

**Mutation Score = (7 / 7) × 100 = 100%**

All seven selected mutants were killed by the existing 10 test cases.

The results demonstrate that the test suite successfully detected the seven deliberately introduced faults in storm restoration thresholds, logical conditions, popup-outage handling, and storm-generation limits.

An important finding was that M3 passed all eight original decision-coverage tests but was killed by the additional storm-pool test. This demonstrates how tests targeting specific behavioral requirements can detect faults that decision-coverage tests alone may miss.

The 100% mutation score applies to the seven selected mutants and does not imply that every possible mutant of `generateStorms()` would be detected.
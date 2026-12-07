import { describe, test, expect } from "@jest/globals";
import Leaderboard from "../classes/Leaderboard";
import LeaderboardEntry from "../classes/LeaderboardEntry";

describe("Leaderboard classes", () => {
    // FR-2B: an entry stores the player's name and score
    test("LeaderboardEntry stores its name and score", () => {
        const entry = new LeaderboardEntry("Player", 4200);

        expect(entry.name).toBe("Player");
        expect(entry.score).toBe(4200);
    });

    // FR-2A: a leaderboard starts with no entries
    test("Leaderboard starts empty", () => {
        expect(new Leaderboard().entries).toEqual([]);
    });
});

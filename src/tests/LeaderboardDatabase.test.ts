import { describe, test, expect, jest, afterEach, afterAll } from "@jest/globals";
import {
    DATABASE,
    loadLeaderboardEntriesFromDB,
    submitLeaderboardScore,
} from "../lib/DatabaseUtil.server";
import LeaderboardEntry from "../classes/LeaderboardEntry";

type QueryFn = (sql: string, params?: unknown[]) => Promise<unknown>;

interface FakeConnectionOptions {
    lockAcquired?: number;
    existingScores?: number[];
    rankedIds?: number[];
    failOnInsert?: boolean;
}

// A stand-in for a MariaDB connection, so submissions never touch the real leaderboard
function fakeConnection(options: FakeConnectionOptions = {}) {
    const {
        lockAcquired = 1,
        existingScores = [],
        rankedIds = [],
        failOnInsert = false,
    } = options;

    const query = jest.fn<QueryFn>(async (sql: string) => {
        if (sql.includes("GET_LOCK")) {
            return [{ acquired: lockAcquired }];
        }
        if (sql.includes("RELEASE_LOCK")) {
            return [{ released: 1 }];
        }
        if (sql.includes("SELECT id, score")) {
            return existingScores.map((score, i) => ({ id: i + 1, score }));
        }
        if (sql.includes("INSERT")) {
            if (failOnInsert) {
                throw new Error("insert failed");
            }
            return { affectedRows: 1 };
        }
        if (sql.includes("SELECT id")) {
            return rankedIds.map((id) => ({ id }));
        }
        if (sql.includes("DELETE")) {
            return { affectedRows: rankedIds.length - 5 };
        }
        throw new Error(`Unexpected query: ${sql}`);
    });

    const connection = {
        query,
        beginTransaction: jest.fn(async () => {}),
        commit: jest.fn(async () => {}),
        rollback: jest.fn(async () => {}),
        release: jest.fn(async () => {}),
    };

    const getConnection = jest
        .spyOn(DATABASE, "getConnection")
        .mockResolvedValue(connection as never);

    const ranQuery = (text: string) =>
        query.mock.calls.some(([sql]) => sql.includes(text));

    return { connection, query, getConnection, ranQuery };
}

describe("submitLeaderboardScore", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    // FR-2C: invalid submissions are rejected before connecting
    test.each([
        ["a leaderboard ID below 1", 0, "Player", 500],
        ["a non-integer leaderboard ID", 1.5, "Player", 500],
        ["a score below 100", 1, "Player", 99],
        ["a non-integer score", 1, "Player", 500.5],
        ["an empty name", 1, "   ", 500],
        ["a name over 40 characters", 1, "x".repeat(41), 500],
    ])("rejects %s", async (_label, leaderboardId, name, score) => {
        const getConnection = jest.spyOn(DATABASE, "getConnection");

        await expect(submitLeaderboardScore(leaderboardId, name, score))
            .rejects.toThrow("Invalid leaderboard submission.");
        expect(getConnection).not.toHaveBeenCalled();
    });

    // FR-2C: simultaneous submissions wait for the leaderboard lock
    test("fails when the leaderboard lock can't be acquired", async () => {
        const { connection, ranQuery } = fakeConnection({ lockAcquired: 0 });

        await expect(submitLeaderboardScore(1, "Player", 500))
            .rejects.toThrow("Leaderboard is busy. Please try again.");
        expect(connection.beginTransaction).not.toHaveBeenCalled();
        expect(ranQuery("RELEASE_LOCK")).toBe(false);
        expect(connection.release).toHaveBeenCalledTimes(1);
    });

    // FR-2C: a score that doesn't beat fifth place is not saved
    test("returns false when the score doesn't make the top 5", async () => {
        const { connection, ranQuery } = fakeConnection({
            existingScores: [9000, 8000, 7000, 6000, 5000],
        });

        const saved = await submitLeaderboardScore(1, "Player", 5000);

        expect(saved).toBe(false);
        expect(ranQuery("INSERT")).toBe(false);
        expect(connection.rollback).toHaveBeenCalledTimes(1);
        expect(connection.commit).not.toHaveBeenCalled();
        expect(ranQuery("RELEASE_LOCK")).toBe(true);
        expect(connection.release).toHaveBeenCalledTimes(1);
    });

    // FR-2B and FR-2C: a qualifying score is saved with the player's trimmed name
    test("saves a score when the leaderboard has fewer than 5 entries", async () => {
        const { connection, query, ranQuery } = fakeConnection({
            existingScores: [9000, 8000],
            rankedIds: [1, 2, 3],
        });

        const saved = await submitLeaderboardScore(1, "  Player  ", 500);

        expect(saved).toBe(true);
        const insert = query.mock.calls.find(([sql]) => sql.includes("INSERT"));
        expect(insert?.[1]).toEqual([1, "Player", 500]);
        expect(ranQuery("DELETE")).toBe(false);
        expect(connection.commit).toHaveBeenCalledTimes(1);
        expect(connection.release).toHaveBeenCalledTimes(1);
    });

    // FR-2A: the leaderboard keeps only the top 5 entries
    test("removes entries pushed below fifth place", async () => {
        const { connection, query } = fakeConnection({
            existingScores: [9000, 8000, 7000, 6000, 5000],
            rankedIds: [1, 2, 6, 3, 4, 5],
        });

        const saved = await submitLeaderboardScore(1, "Player", 8500);

        expect(saved).toBe(true);
        const deletion = query.mock.calls.find(([sql]) => sql.includes("DELETE"));
        expect(deletion?.[0]).toContain("IN (?)");
        expect(deletion?.[1]).toEqual([5]);
        expect(connection.commit).toHaveBeenCalledTimes(1);
    });

    test("rolls back and releases everything when a query fails", async () => {
        const { connection, ranQuery } = fakeConnection({ failOnInsert: true });

        await expect(submitLeaderboardScore(1, "Player", 500)).rejects.toThrow("insert failed");
        expect(connection.rollback).toHaveBeenCalledTimes(1);
        expect(connection.commit).not.toHaveBeenCalled();
        expect(ranQuery("RELEASE_LOCK")).toBe(true);
        expect(connection.release).toHaveBeenCalledTimes(1);
    });
});

describe("loadLeaderboardEntriesFromDB", () => {
    afterAll(async () => {
        await DATABASE.end();
    });

    // FR-2D: the title screen shows the scenario's leaderboard, highest score first
    test("loads a leaderboard's entries in descending score order", async () => {
        const entries = await loadLeaderboardEntriesFromDB(1);

        expect(entries.length).toBeGreaterThan(0);
        for (const entry of entries) {
            expect(entry).toBeInstanceOf(LeaderboardEntry);
        }
        const scores = entries.map((entry) => entry.score);
        expect(scores).toEqual([...scores].sort((a, b) => b - a));
    });

    test("returns no entries for a leaderboard that doesn't exist", async () => {
        expect(await loadLeaderboardEntriesFromDB(-1)).toEqual([]);
    });
});

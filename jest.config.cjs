module.exports = {
    preset: "ts-jest",
    testEnvironment: "node",
    testMatch: ["**/*.test.ts"],
    transform: {
        "^.+\\.tsx?$": [
            "ts-jest",
            {
                tsconfig: {
                    target: "es2023",
                    lib: ["ES2023", "DOM"],
                    esModuleInterop: true,
                    allowImportingTsExtensions: true,
                },
                // allowImportingTsExtensions normally requires noEmit, but
                // ts-jest has to emit JS; Jest resolves the .ts paths itself.
                diagnostics: { ignoreCodes: [5096] },
            },
        ],
    },
};

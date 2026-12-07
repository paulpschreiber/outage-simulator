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
                },
            },
        ],
    },
};

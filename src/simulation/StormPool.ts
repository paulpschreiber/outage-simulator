export interface StormDefinition {
    name: string;
    latitude: number;
    longitude: number;
    size: number;
    damage: number;
    populationAffected: number;
}

export const stormPool: StormDefinition[] = [
    {
        name: "Detroit Supercell",
        latitude: 42.3314,
        longitude: -83.0458,
        size: 25000,
        damage: 0.65,
        populationAffected: 19837
    },
    {
        name: "Big rapids Thunderstorm",
        latitude: 43.6981,
        longitude: -85.4837,
        size: 12000,
        damage: 0.30,
        populationAffected: 1288
    },
    {
        name: "Muskegon Windstorm",
        latitude: 43.2342,
        longitude: -86.2484,
        size: 18000,
        damage: 0.40,
        populationAffected:2423
    },
    {
        name: "Mt. Pleasant Thunderstorm",
        latitude: 43.2700,
        longitude: -84.7750,
        size: 15000,
        damage: 0.35,
        populationAffected:1881
    },
    {
        name: "Saginaw Thunderstorm",
        latitude: 43.4195,
        longitude: -83.9508,
        size: 18000,
        damage: 0.45,
        populationAffected: 3230
    },
    {
        name: "Traverse City Windstorm",
        latitude: 44.7631,
        longitude: -85.6206,
        size: 16000,
        damage: 0.40,
        populationAffected: 2209
    },
    {
        name: "Mackinaw City Thunderstorm",
        latitude: 45.7775,
        longitude: -84.7278,
        size: 12000,
        damage: 0.30,
        populationAffected:1000
    }
]
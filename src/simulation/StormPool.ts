export interface StormDefinition {
    name: string;
    latitude: number;
    longitude: number;
    size: number;
    damage: number;
    populationAffected: number;
}

// FR-6E: predefined Michigan storms that can spawn during play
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
    },
    {
        name: "Grand Rapids Severe Windstorm",
        latitude: 42.9634,
        longitude: -85.6681,
        size: 24000,
        damage: 0.50,
        populationAffected: 8500
    },
    {
        name: "Lansing Ice Storm ",
        latitude: 42.7325,
        longitude: -84.5555,
        size: 2200,
        damage: 0.55,
        populationAffected: 6500,
    },
    {
        name: "Flint Thunderstorm",
        latitude: 43.0125,
        longitude: -83.6875,
        size: 20000,
        damage: 0.45,
        populationAffected: 4800 
    },
    {
        name: "Ann Arbor Windstorm",
        latitude: 42.2808,
        longitude: -83.7430,
        size: 19000,
        damage: 0.40,
        populationAffected: 4200
    },
    {
        name: "Holland Severe Thunderstorm",
        latitude: 42.7875,
        longitude: -86.1089,
        size: 16000,
        damage: 0.35,
        populationAffected: 2100
    },
    {
        name: "Jackson Ice Storm",
        latitude: 42.2459,
        longitude: -84.4013,
        size: 18000,
        damage: 0.50,
        populationAffected: 3600
    },
    {
        name: "Midland Windstorm",
        latitude: 43.6156,
        longitude: -84.2472,
        size: 15000,
        damage: 0.35,
        populationAffected: 2300
    },
    {
        name: "Bay City Thunderstorm",
        latitude: 43.5945,
        longitude: -83.8889,
        size: 17000,
        damage: 0.40,
        populationAffected: 2700
    },
    {
        name: "Alpena Severe Storm",
        latitude: 45.0617,
        longitude: -83.4328,
        size: 14000,
        damage: 0.40,
        populationAffected: 1700
    },
    {
        name: "Cadillac Windstorm",
        latitude: 44.2519,
        longitude: -85.4012,
        size: 15000,
        damage: 0.35,
        populationAffected: 1900
    }

]
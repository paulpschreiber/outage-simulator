# Outage Simulator: System Architecture

```mermaid
flowchart LR
    Player(["Player"])
    Tiles["ArcGIS map tiles<br/>(external)"]

    subgraph Browser["Browser: React client"]
        direction TB
        Pages["Pages (react-router)<br/>/ Leaderboard.tsx<br/>/app Simulation.tsx<br/>/tutorial Tutorial.tsx"]
        Map["Leaflet map<br/>(react-leaflet)"]
        Game["Game logic<br/>GameManager · OutageDiscovery<br/>MainStormGenerator · StormPool<br/>Crew assignment · RouteMath<br/>SimulationScoring"]
        Model["Classes<br/>Scenario · Storm · Crew<br/>Point · LeaderboardEntry"]
        Pages --> Map
        Pages --> Game --> Model
    end

    subgraph Compose["Docker Compose"]
        direction TB
        subgraph Web["web :5173 (Vite server, Node 22)"]
            direction TB
            Vite["Serves the React client"]
            subgraph Actions["Server actions (*.server.ts)"]
                SR["ScenarioRepo.server.ts<br/>loadSelectedScenario<br/>loadScenarioByID"]
                DU["DatabaseUtil.server.ts<br/>loadLeaderboardEntriesFromDB<br/>submitLeaderboardScore"]
                RS["routing.server.ts<br/>fetchRoute"]
            end
        end
        DB[("db :3306 (MariaDB)<br/>scenario · storm · crew<br/>scenario_initial_state<br/>leaderboard_entry")]
        Setup["setup-script<br/>(runs once)<br/>setup_db.ts"]
        OSRM["osrm :5000<br/>osrm-routed"]
        Prep["osrm-prepare<br/>(runs once)"]
        Data[/"./osrm-data<br/>OSM extract"/]
    end

    Env[/".env<br/>DB_* · SCENARIO_NAME<br/>OSRM_URL · OSRM_REGION"/]

    Player -- HTTP --> Vite
    Vite -. "page + JS" .-> Browser
    Map -- "tiles" --> Tiles
    Pages -- "RPC: load scenario" --> SR
    Pages -- "RPC: leaderboard" --> DU
    Pages -- "RPC: crew route" --> RS
    SR -- "ts-sql-query" --> DB
    DU -- "lock + transaction" --> DB
    RS -- "HTTP route API<br/>(straight-line fallback)" --> OSRM
    Setup -- "create tables, seed" --> DB
    Prep -- "extract, partition, customize" --> Data
    OSRM -- "reads" --> Data
    Env -.-> Web
    Env -.-> Setup
    Env -.-> DB
```

## How it fits together

- **Browser.** React renders three pages. The simulation runs entirely in the browser: `GameManager` updates storms, crews and cost each tick, and `OutageDiscovery` and `MainStormGenerator` add new storms as old ones are restored. Leaflet draws the map using ArcGIS street tiles.
- **Server actions.** Every function exported from a `*.server.ts` file runs on the Vite server. The React code imports and calls these functions as if they were local, and the vite-plugin-server-actions plugin turns each call into an HTTP request. As a result, database credentials and the OSRM address never reach the browser.
  - `loadSelectedScenario` loads the scenario named by `SCENARIO_NAME`.
  - `loadLeaderboardEntriesFromDB` and `submitLeaderboardScore` read and write the top 5 scores. Writes use a database lock and a transaction, so players finishing at the same time don't overwrite each other.
  - `fetchRoute` asks OSRM for a road route. If OSRM isn't configured, can't be reached or finds no route, it returns a straight line instead.
- **Docker Compose** runs five services:

  | Service | What it does | Port |
  |---|---|---|
  | `db` | MariaDB, which stores scenarios and leaderboards | 3306 |
  | `setup-script` | Runs `setup_db.ts` once to create the tables and seed the scenarios | |
  | `web` | Vite server: serves the client and runs the server actions | 5173 |
  | `osrm-prepare` | Processes the OpenStreetMap extract in `./osrm-data` once | |
  | `osrm` | Road routing server | 5000 |

  `web` and `setup-script` wait until `db` is healthy before they start. `osrm` starts once `osrm-prepare` has finished.
- **Configuration.** Settings come from `.env`, described in the [README](../README.md#environment-variables). Inside Compose, `web` reaches the other services by name: `DB_HOST=db` and `OSRM_URL=http://osrm:5000/route/v1`.

See [Requirements.md](Requirements.md#architecture-decision-vite-server-actions-react-and-docker-compose) for why this architecture replaced the original Flask design.

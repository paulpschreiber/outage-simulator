# Outage Simulator Project

Our demo site can be found at https://outage.paulpschreiber.com/

## Requirements

[documents/Requirements.md](documents/Requirements.md) lists the project's requirements. It covers:

- functional and non-functional requirements, restraints and use cases
- the class designs and their test cases
- the decisions to use one storm scenario and the current architecture (Vite server actions, React, Docker Compose)

Each requirement links to the lines of code that implement it, with notes where the code differs. Requirement IDs also appear in code comments, such as `// FR-5A:`, so you can search the code for a requirement's ID to find where it's implemented.

## Basic Setup

- Run `npm install` inside the project
- Create a `.env` file in the root folder (see [Environment variables](#environment-variables))
- Run docker compose up and wait for all containers to be healthy
- Run `npm run dev` to start the web server

## Environment variables

Docker Compose, the database setup script and the app all read these from `.env`.

| Variable | Required | What it does |
|---|---|---|
| `DB_HOST` | Yes | Host name or IP address of the MariaDB server. Use `127.0.0.1` when the database runs from `docker-compose.yml` on the same machine. The port is always `3306`. |
| `DB_USER` | Yes | Database user the app connects as. Docker Compose creates this user when the database container is first set up. |
| `DB_PASSWORD` | Yes | Password for `DB_USER`. Docker Compose sets it on the same first setup. |
| `DB_NAME` | Yes | Name of the database. Should be `outage`: the setup script always creates its tables in `outage`, and the app falls back to `outage` if this is unset. |
| `OSRM_URL` | No | Route endpoint of the OSRM server crews use for road routes, e.g. `http://localhost:5000/route/v1`. The app server reads it, not the browser. If unset, crews travel in straight lines. Docker Compose sets it to `http://osrm:5000/route/v1` for the `web` service. |
| `SCENARIO_NAME` | No | Name of the scenario to play, matching the `name` column of the `scenario` table. Defaults to `Full Class Test Scenario`. The app server reads it when the page loads, so restart the server after changing it. If no scenario has that name, the server logs an error listing the available names. See [Adding a scenario](#adding-a-scenario). |
| `OSRM_REGION` | No | Name of the OpenStreetMap extract in `osrm-data/`, without `.osm.pbf`. Defaults to `us-midwest-latest`. Only used by Docker Compose. |

Example:

```
DB_HOST=127.0.0.1
DB_USER=outage_app
DB_PASSWORD=change-me
DB_NAME=outage
OSRM_URL=http://localhost:5000/route/v1
SCENARIO_NAME=Full Class Test Scenario
```

The `DB_*` user, password and database name are applied only when the MariaDB container starts with an empty data volume. To change them later, remove the volume (`docker compose down -v`) and start again.

## Adding a scenario

1. Insert a row into the `scenario` table with a unique `name` and a `leaderboard_id`. Scenarios that share a `leaderboard_id` share a leaderboard.
2. Insert its `storm`, `crew` and `scenario_initial_state` rows, using the new scenario's `id` as their `scenario_id`.
3. Set `SCENARIO_NAME` in `.env` to the scenario's name and restart the app server.

The tables are defined in [`src/scripts/database.json`](src/scripts/database.json). The seeded "Full Class Test Scenario" in [`src/scripts/test_data.json`](src/scripts/test_data.json) and [`src/scripts/setup_db.ts`](src/scripts/setup_db.ts) shows example values for each table.

## Crew routing (OSRM)

Crews drive along road routes from a self-hosted OSRM server. The `fetchRoute` server action (`src/lib/routing.server.ts`) calls OSRM's HTTP API from the app server. Its endpoint is set by `OSRM_URL` (see [Environment variables](#environment-variables)).

To run OSRM with Docker Compose, download an OpenStreetMap extract from [Geofabrik](https://download.geofabrik.de/) into `osrm-data/` first. The default is [`us-midwest-latest.osm.pbf`](https://download.geofabrik.de/north-america/us-midwest-latest.osm.pbf); to use a different file, set `OSRM_REGION` in `.env` to its name without `.osm.pbf`. Then run `docker compose up -d osrm`. The first start preprocesses the map, which can take a long time and several GB of memory for the Midwest; later starts reuse the processed files.

Travel time scales with OSRM's estimated driving time: 1 hour of driving takes 30 game seconds, with a minimum of 1 s and a maximum of 60 s (see `src/simulation/RouteMath.ts`). If the variable is unset or OSRM is unreachable, crews fall back to a straight-line path.

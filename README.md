# Outage Simulator Project

## Basic Setup

- Run `npm install` inside the project
- Create `.env` file inside the root folder. The environment variables are:
  - DB_HOST: IP address of the database
  - DB_USER: Database username for the app
  - DB_PASSWORD: Password for the app
  - DB_NAME: Should be `outage`
- Run docker compose up and wait for all containers to be healthy
- Run `npm run dev` to start the web server

## Crew routing (OSRM)

Crews drive along road routes from [leaflet-routing-machine](https://www.liedman.net/leaflet-routing-machine/) using a self-hosted OSRM server. Set its route endpoint in `.env`:

```
VITE_OSRM_URL=http://localhost:5000/route/v1
```

To run OSRM with Docker Compose, download an OpenStreetMap extract from [Geofabrik](https://download.geofabrik.de/) into `osrm-data/` first. The default is [`us-midwest-latest.osm.pbf`](https://download.geofabrik.de/north-america/us-midwest-latest.osm.pbf); to use a different file, set `OSRM_REGION` in `.env` to its name without `.osm.pbf`. Then run `docker compose up -d osrm`. The first start preprocesses the map, which can take a long time and several GB of memory for the Midwest; later starts reuse the processed files.

Travel time scales with OSRM's estimated driving time: 1 hour of driving takes 30 game seconds, with a minimum of 1 s and a maximum of 60 s (see `src/simulation/RouteMath.ts`). If the variable is unset or OSRM is unreachable, crews fall back to a straight-line path.

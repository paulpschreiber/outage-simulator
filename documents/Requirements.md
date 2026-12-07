# Outage Simulator: Requirements

This document is the up-to-date requirements documentation for the project. Where it differs from the original documents in this folder, this document is correct.

It was built from three source documents:

- **Final Report CS 4900.docx**: functional and non-functional requirements, restraints, and class design
- **TestCases.docx**: class-level requirements and unit test cases
- **Traceability tables Final.xlsx**: requirement → use case → design method traceability

Requirement text is copied word for word from the sources, except where noted under [Scope Decision: Single Scenario](#scope-decision-single-scenario) and [Architecture Decision](#architecture-decision-vite-server-actions-react-and-docker-compose).

FR-5 (Crew Routing) and FR-6 (Pop-up Outages and New Storms) are not in the source documents. They were added to cover features built since.

Each requirement has an *In code* line linking to the lines that implement it. Where the code only partly meets a requirement, or differs from it, a short note in brackets says how. "Not in code" means nothing in the repository implements it.

---

## Scope Decision: Single Scenario

The project has been scoped down to **one storm scenario** instead of multiple selectable scenarios. As a result:

- There is no scenario selection step in the game. The simulation loads one scenario, chosen on the server by the `SCENARIO_NAME` environment variable (default "Full Class Test Scenario"). Other scenarios can be added to the database and chosen the same way.
- There is one leaderboard, belonging to that scenario, instead of one leaderboard per scenario. It ranks a single combined score, so the title screen shows one leaderboard instead of two.
- The scenario database holds the single static scenario.

The affected requirements (FR-1A, FR-1B, FR-1C, FR-2A, FR-2B, FR-2D, FR-2E) and use cases (UC1, UC7, UC8) have been revised below. Each revised requirement keeps its original wording in an *Originally* note.

---

## Architecture Decision: Vite Server Actions, React and Docker Compose

The project uses a different architecture from the one in the Final Report:

- **Backend:** Vite server actions ([vite-plugin-server-actions](../vite.config.ts#L4-L8)) written in TypeScript, instead of the Python library Flask. Functions in `*.server.ts` files, such as the database access in [DatabaseUtil.server.ts](../src/lib/DatabaseUtil.server.ts) and the routing in [routing.server.ts](../src/lib/routing.server.ts), run on the server. The React code calls them like ordinary functions. The same Vite server also serves the React client, so there is no separate backend process.
- **Frontend:** React with the Leaflet library (through react-leaflet), as originally planned.
- **Docker Compose:** [docker-compose.yml](../docker-compose.yml) runs five services instead of two:
  - `db`: the MariaDB database
  - `setup-script`: a one-time container that creates the tables and seeds the scenario
  - `web`: the Vite server, which serves the app and runs the server actions
  - `osrm-prepare`: a one-time container that processes the OpenStreetMap road data
  - `osrm`: the OSRM routing server, which gives crews road routes to drive along

The affected requirements (NF-1A, NF-1C) have been revised below. Each keeps its original wording in an *Originally* note.

---

## Functional Requirements

### FR-1 Features

- **FR-1A:** The system shall allow users to run the simulator that explores a predefined storm scenario with outages across locations in Michigan.
  - *Originally:* The system shall allow users to run the simulator that explores predefined storm scenarios with outages across locations in Michigan.
  - *Traced use cases:* UC1, UC2, UC3, UC4, UC5, UC6
  - *In code:* [App.tsx:39](../src/App.tsx#L39) (`/app` route), [Simulation.tsx:30](../src/Simulation.tsx#L30) (simulation screen), [GameManager.ts:31-34](../src/classes/GameManager.ts#L31-L34) (`scenarioStart`)
- **FR-1B:** The system shall have a single storm scenario based on past storms in history.
  - *Originally:* The system shall have different selectable storm scenarios based on past storms in history, similar to a difficulty level in a game.
  - *Traced use cases:* UC1
  - *In code:* [App.tsx:12-13](../src/App.tsx#L12-L13) (loads the selected scenario), [ScenarioRepo.server.ts:125-157](../src/lib/ScenarioRepo.server.ts#L125-L157) (`loadSelectedScenario`, chosen by `SCENARIO_NAME`, default "Full Class Test Scenario"), [test_data.json:6-8](../src/scripts/test_data.json#L6-L8) (scenario data) *(an empty second scenario is still seeded at [test_data.json:2-5](../src/scripts/test_data.json#L2-L5))*
- **FR-1C:** The scenario shall have a leaderboard for lowest cost in terms of money spent and fastest complete restoration in a unit of minutes.
  - *Originally:* Each scenario shall have its own leaderboard for lowest cost in terms of money spent and fastest complete restoration in a unit of minutes.
  - *Traced use cases:* UC6, UC7, UC8
  - *In code:* [SimulationScoring.ts:5-15](../src/simulation/SimulationScoring.ts#L5-L15) (score formula), [DatabaseUtil.server.ts:29-44](../src/lib/DatabaseUtil.server.ts#L29-L44) (load leaderboard) *(ranks one combined score of customers restored and cost, not cost and restoration time separately)*
- **FR-1D:** During simulation, Users shall keep track of a budget and allocated resources, attempting to minimize costs and time for a complete storm restoration.
  - *Traced use cases:* UC3, UC4, UC5
  - *In code:* [GameManager.ts:74-77](../src/classes/GameManager.ts#L74-L77) (adds cost each tick), [Simulation.tsx:90-93](../src/Simulation.tsx#L90-L93) (live score), [Simulation.tsx:689-711](../src/Simulation.tsx#L689-L711) (operating cost display) *(tracks money spent; there is no budget limit)*
- **FR-1E:** During Simulation, Users shall assign outage teams to locations to restore storms.
  - *Traced use cases:* UC3
  - *In code:* [Simulation.tsx:135](../src/Simulation.tsx#L135) (`assignCrewToStorm`), [Simulation.tsx:593-599](../src/Simulation.tsx#L593-L599) (storm dropdown), [BasicCrewAssignment.ts:7-54](../src/simulation/BasicCrewAssignment.ts#L7-L54), [CrewReassignment.ts:8-58](../src/simulation/CrewReassignment.ts#L8-L58) *(the FR-1E comment at [Crew.ts:26](../src/classes/Crew.ts#L26) is on `moveCrew`, which the game never calls)*

### FR-2 Data Handling

- **FR-2A:** The system shall maintain a single leaderboard for the storm scenario.
  - *Originally:* The system shall maintain a separate leaderboard for each storm scenario.
  - *Traced use cases:* UC7, UC8
  - *In code:* [database.json:11-17](../src/scripts/database.json#L11-L17) (`leaderboard_entry` table), [tScenario.ts:7](../src/schemas/tScenario.ts#L7) (scenario's `leaderboard_id`), [App.tsx:17-19](../src/App.tsx#L17-L19) (loads the scenario's leaderboard)
- **FR-2B:** Each leaderboard entry shall contain total resources used and total restoration time for the scenario along with a corresponding name.
  - *Originally:* Each leaderboard entry shall contain total resources used and total restoration time for each scenario along with a corresponding name.
  - *Traced use cases:* UC6, UC7
  - *In code:* [LeaderboardEntry.ts:3-4](../src/classes/LeaderboardEntry.ts#L3-L4), [tLeaderboardEntry.ts:4-9](../src/schemas/tLeaderboardEntry.ts#L4-L9) *(an entry stores only `name` and `score`; a type with `restorationTime` and `resourcesUsed` exists at [Scenario.ts:4-8](../src/classes/Scenario.ts#L4-L8) but is unused)*
- **FR-2C:** Upon the end of the simulation, the server shall ask the user for their name, to be recorded and used for a leaderboard entry.
  - *Traced use cases:* UC6, UC7
  - *In code:* [Simulation.tsx:368-418](../src/Simulation.tsx#L368-L418) (checks whether the score qualifies), [Simulation.tsx:1032-1047](../src/Simulation.tsx#L1032-L1047) (name input), [Simulation.tsx:421-462](../src/Simulation.tsx#L421-L462) (submits it), [DatabaseUtil.server.ts:47-164](../src/lib/DatabaseUtil.server.ts#L47-L164) (`submitLeaderboardScore`) *(asks only when the score makes the top 5; the comment at [GameManager.ts:124](../src/classes/GameManager.ts#L124) still says this is not done)*
- **FR-2D:** One leaderboard shall be displayed to all users at the beginning of the simulation that ranks users by a single score combining customers restored and total resources used.
  - *Originally:* Two leaderboards shall be displayed to all users at the beginning of the simulation that ranks users based total resources and total restoration time.
  - *Traced use cases:* UC2, UC8
  - *In code:* [Leaderboard.tsx:8-28](../src/Leaderboard.tsx#L8-L28) (title-screen list), [App.tsx:38](../src/App.tsx#L38), [SimulationScoring.ts:5-15](../src/simulation/SimulationScoring.ts#L5-L15) (score formula) *(shows the top 5 entries, highest score first)*
- **FR-2E:** The system shall maintain a database containing the static storm scenario.
  - *Originally:* The system shall maintain a database of static storm scenarios.
  - *Traced use cases:* UC1, UC3, UC8
  - *In code:* [database.json:4-51](../src/scripts/database.json#L4-L51) (tables), [setup_db.ts:106-160](../src/scripts/setup_db.ts#L106-L160) (seeds the scenario), [DatabaseUtil.server.ts:167-205](../src/lib/DatabaseUtil.server.ts#L167-L205) (`loadAllScenariosFromDB`) *(storms spawned during play come from the hard-coded [StormPool.ts:11](../src/simulation/StormPool.ts#L11), not the database)*

### FR-3 Calculations

- **FR-3A:** The system shall keep track of the cost to deploy and position of each crew.
  - *Traced use cases:* UC3, UC4, UC5
  - *In code:* [Crew.ts:5-7](../src/classes/Crew.ts#L5-L7) (`location`, `efficiency`, `cost`), [Point.ts:5-10](../src/classes/Point.ts#L5-L10)
- **FR-3B:** The system shall keep track of the size and position of a storm.
  - *Traced use cases:* UC3, UC4, UC5
  - *In code:* [Storm.ts:5](../src/classes/Storm.ts#L5) (`size`), [Storm.ts:8](../src/classes/Storm.ts#L8) (`center`), [Simulation.tsx:870-888](../src/Simulation.tsx#L870-L888) (drawn as a circle)
- **FR-3C:** The system shall perform calculations based on FR-3A and FR-3B to add to the budget tracked by a given simulation instance.
  - *Traced use cases:* UC4, UC7
  - *In code:* [GameManager.ts:74-77](../src/classes/GameManager.ts#L74-L77) (adds `crew.cost / 30` per working crew each tick) *(uses crew cost only; travel isn't charged and [Crew.calcRate](../src/classes/Crew.ts#L21-L23) is unused)*

### FR-4 Learnability

- **FR-4A:** The system shall display a pop-up page before the simulation starts explaining how to use the simulation, such as how to send a crew to a storm site.
  - *Traced use cases:* UC2
  - *In code:* [Tutorial.tsx:6-38](../src/Tutorial.tsx#L6-L38), [App.tsx:40](../src/App.tsx#L40) (`/tutorial` route), [Leaderboard.tsx:40](../src/Leaderboard.tsx#L40) (link from title screen) *(a separate page, not a pop-up before the simulation)*

### FR-5 Crew Routing

*Added after the source documents, to cover the OSRM routing built since. The code marks these points with `FR-5` comments.*

- **FR-5A:** When a crew is assigned to a storm, the system shall request a road route from the crew's current position to the storm site from an OSRM routing server. The request shall run on the server and reject invalid coordinates.
  - *Traced use cases:* UC3, UC9
  - *In code:* [Simulation.tsx:216-217](../src/Simulation.tsx#L216-L217) (route request), [routing.server.ts:49-89](../src/lib/routing.server.ts#L49-L89) (`fetchRoute`), [routing.server.ts:38-47](../src/lib/routing.server.ts#L38-L47) (`isLatLng`); tests in [routing.test.ts](../src/tests/routing.test.ts)
- **FR-5B:** Travel time shall scale with OSRM's estimated driving time: one hour of driving takes 30 game seconds, clamped between 1 and 60 seconds.
  - *Traced use cases:* UC3, UC4, UC9, UC10
  - *In code:* [RouteMath.ts:3-7](../src/simulation/RouteMath.ts#L3-L7) (constants), [RouteMath.ts:26-31](../src/simulation/RouteMath.ts#L26-L31) (`travelMsFor`); tests in [RouteMath.test.ts:11-23](../src/tests/RouteMath.test.ts#L11-L23)
- **FR-5C:** While a crew travels, the system shall draw its route on the map and move its marker along the route.
  - *Traced use cases:* UC4, UC10
  - *In code:* [Simulation.tsx:801-812](../src/Simulation.tsx#L801-L812) (route line), [Simulation.tsx:312-334](../src/Simulation.tsx#L312-L334) (marker animation), [RouteMath.ts:33-73](../src/simulation/RouteMath.ts#L33-L73) (`positionAlong`); tests in [RouteMath.test.ts:25-85](../src/tests/RouteMath.test.ts#L25-L85)
- **FR-5D:** A crew shall start restoring a storm only once it arrives.
  - *Traced use cases:* UC3, UC4, UC10
  - *In code:* [Simulation.tsx:232-244](../src/Simulation.tsx#L232-L244) (arrival timer)
- **FR-5E:** A crew reassigned while travelling shall be rerouted from its current on-screen position, and its old route shall be dropped.
  - *Traced use cases:* UC3, UC9
  - *In code:* [Simulation.tsx:185-188](../src/Simulation.tsx#L185-L188) (start position), [Simulation.tsx:208-221](../src/Simulation.tsx#L208-L221) (drops the old route and ignores stale responses)
- **FR-5F:** If OSRM is not configured or cannot be reached, crews shall travel in a straight line at 60 km/h.
  - *Traced use cases:* UC3, UC9
  - *In code:* [routing.server.ts:30-36](../src/lib/routing.server.ts#L30-L36) (`straightLineRoute`), [routing.server.ts:57-59](../src/lib/routing.server.ts#L57-L59) and [routing.server.ts:84-87](../src/lib/routing.server.ts#L84-L87) (fallbacks), [RouteMath.ts:9-10](../src/simulation/RouteMath.ts#L9-L10) (fallback speed); tests in [routing.test.ts](../src/tests/routing.test.ts)

### FR-6 Pop-up Outages and New Storms

*Added after the source documents, to cover the dynamic storms built since. The code marks these points with `FR-6` comments.*

- **FR-6A:** When a main storm passes 25%, 50% and 75% restored, the system shall roll once at each mark for a pop-up outage. The chance shall equal the storm's damage value.
  - *Traced use cases:* UC4, UC11
  - *In code:* [OutageDiscovery.ts:5-6](../src/simulation/OutageDiscovery.ts#L5-L6) (milestones), [OutageDiscovery.ts:35-62](../src/simulation/OutageDiscovery.ts#L35-L62) (rolls), [GameManager.ts:95-100](../src/classes/GameManager.ts#L95-L100) (called each tick); tests in [OutageDiscovery.test.ts](../src/tests/OutageDiscovery.test.ts)
- **FR-6B:** A pop-up outage shall affect 5–20% of its parent storm's initial population. Its radius shall be 15% of the parent's, kept between 500 m and 5,000 m, and it shall appear just outside the parent's circle.
  - *Traced use cases:* UC4, UC11
  - *In code:* [OutageDiscovery.ts:66-104](../src/simulation/OutageDiscovery.ts#L66-L104) (`generateOutage`)
- **FR-6C:** No more than 4 unrestored pop-up outages shall exist at once.
  - *Traced use cases:* UC4, UC11
  - *In code:* [OutageDiscovery.ts:7-8](../src/simulation/OutageDiscovery.ts#L7-L8) (cap), [OutageDiscovery.ts:17-21](../src/simulation/OutageDiscovery.ts#L17-L21) (count), [OutageDiscovery.ts:47-50](../src/simulation/OutageDiscovery.ts#L47-L50) (check)
- **FR-6D:** The system shall alert the player to each new pop-up outage. Pop-up outages shall be shown as dashed amber circles on the map, labelled "Additional Outage" in the sidebar, and listed in their own group in the crew dropdown. Restored pop-up outages shall be hidden from the sidebar.
  - *Traced use cases:* UC4, UC11
  - *In code:* [Simulation.tsx:281-290](../src/Simulation.tsx#L281-L290) (detects new outages), [Simulation.tsx:738-769](../src/Simulation.tsx#L738-L769) (alert), [Simulation.tsx:863-888](../src/Simulation.tsx#L863-L888) (map circles), [Simulation.tsx:505-517](../src/Simulation.tsx#L505-L517) (sidebar label), [Simulation.tsx:474-475](../src/Simulation.tsx#L474-L475) (hides restored ones), [Simulation.tsx:613-630](../src/Simulation.tsx#L613-L630) (dropdown group)
- **FR-6E:** When a main storm reaches 75% restored, the system shall spawn a new main storm from a predefined pool of Michigan storms. A pool storm shall not repeat until the whole pool has been used.
  - *Traced use cases:* UC4, UC12
  - *In code:* [MainStormGenerator.ts:30-37](../src/simulation/MainStormGenerator.ts#L30-L37) (75% trigger), [MainStormGenerator.ts:66-97](../src/simulation/MainStormGenerator.ts#L66-L97) (`createRandomStorm`), [StormPool.ts:11-149](../src/simulation/StormPool.ts#L11-L149) (pool), [GameManager.ts:102-113](../src/classes/GameManager.ts#L102-L113) (called each tick); tests in [MainStormGenerator.test.ts](../src/tests/MainStormGenerator.test.ts)
- **FR-6F:** No more than 4 unrestored main storms shall exist at once. Further spawns shall wait until there is room.
  - *Traced use cases:* UC4, UC12
  - *In code:* [MainStormGenerator.ts:8-15](../src/simulation/MainStormGenerator.ts#L8-L15) (cap and queue), [MainStormGenerator.ts:40-61](../src/simulation/MainStormGenerator.ts#L40-L61) (spawn loop); tests in [MainStormGenerator.test.ts](../src/tests/MainStormGenerator.test.ts)
- **FR-6G:** Pop-up outages shall not create further pop-up outages or new main storms.
  - *Traced use cases:* UC4, UC11, UC12
  - *In code:* [OutageDiscovery.ts:24-27](../src/simulation/OutageDiscovery.ts#L24-L27), [MainStormGenerator.ts:25-28](../src/simulation/MainStormGenerator.ts#L25-L28); tests in [MainStormGenerator.test.ts](../src/tests/MainStormGenerator.test.ts)

---

## Non-Functional Requirements

### NF-1 Platform

- **NF-1A:** The frontend application shall be implemented using React and the Leaflet Javascript Library, with a backend using Vite server actions.
  - *Originally:* The frontend application shall be implemented using React and the Leaflet Javascript Library, with a backend using the python library "Flask".
  - *In code:* [package.json:16-22](../package.json#L16-L22) (React, Leaflet, react-leaflet), [Simulation.tsx:794](../src/Simulation.tsx#L794) (`MapContainer`), [vite.config.ts:4-8](../vite.config.ts#L4-L8) (server actions plugin), [DatabaseUtil.server.ts](../src/lib/DatabaseUtil.server.ts) and [routing.server.ts](../src/lib/routing.server.ts) (server actions)
- **NF-1B:** The application shall serve a user interface to Chromium based browsers.
  - *In code:* Not in code (nothing browser-specific)
- **NF-1C:** The program shall be hosted on a machine running Docker Compose with a container for serving the app and its server actions, a MariaDB container for the database, a container that sets up the database, and OSRM containers for crew road routing.
  - *Originally:* The program shall be hosted on a machine running Docker with a container for serving the app and a MariaDB container for the database.
  - *In code:* [docker-compose.yml:2-17](../docker-compose.yml#L2-L17) (`db`), [docker-compose.yml:20-27](../docker-compose.yml#L20-L27) (`setup-script`), [docker-compose.yml:29-45](../docker-compose.yml#L29-L45) (`web`), [docker-compose.yml:47-56](../docker-compose.yml#L47-L56) (`osrm-prepare`), [docker-compose.yml:58-68](../docker-compose.yml#L58-L68) (`osrm`), [outage-simulator.Dockerfile:20](../outage-simulator.Dockerfile#L20) *(the `web` container runs the Vite dev server)*

### NF-2 Performance

- The program shall support a minimum of 100 concurrent users with a response time of less than 2 seconds for 99% of requests.
  - *In code:* [DatabaseUtil.server.ts:69-84](../src/lib/DatabaseUtil.server.ts#L69-L84) (lock for concurrent leaderboard writes) *(no load tests)*

### NF-3 Usability

- Those familiar with map applications shall be able to understand the user interface within 10 seconds of using it.
  - *In code:* Not in code (can't be measured from code)

### NF-4 Security

- The page served to users shall use the HTTPS protocol and have an SSL certificate provided by Cloudflare.
  - *In code:* Not in code (configured outside the repository)

### NF-5 Scalability

- The program shall support the expansion into map areas other than Michigan.
  - *In code:* [docker-compose.yml:52-65](../docker-compose.yml#L52-L65) (`OSRM_REGION` sets the road map) *(still hard-coded to Michigan: map centre at [Simulation.tsx:32-34](../src/Simulation.tsx#L32-L34), storm pool at [StormPool.ts:11](../src/simulation/StormPool.ts#L11))*

---

## Restraints

### R-1 Hardware Requirements

- The backend server shall require a minimum of 2GB RAM and 2 CPU cores.
  - *In code:* Not in code *(the main `web` process, which serves the app and runs the server actions, is light and fits within 2GB RAM and 2 CPU cores. OSRM needs much more than 2GB of memory: the [README](../README.md#L61) says preparing the Midwest road data takes several GB. Hosting OSRM therefore needs a larger machine, or a separate one.)*

### R-2 Data

- The data used to make the simulation shall be entirely fictional and only represent a theoretical scenario as to not require the use of any sensitive customer information.
  - *In code:* [test_data.json](../src/scripts/test_data.json), [StormPool.ts:11-149](../src/simulation/StormPool.ts#L11-L149) (made-up storms and crews)

---

## Use Cases

UC9–UC12 are not in the source documents. They were added for FR-5 and FR-6.

| Use Case | Description | Design Methods |
|---|---|---|
| UC1: Load Scenario | Setup the scenario: Load the scenario from the database, get the scenario's storm data | `loadAllScenariosFromDB()` |
| UC2: Start Simulation | Initialize values given the scenario, determine the location of crews around the map, and determine the number of outages from the storm | `GameManager.ScenarioStart()`, `Scenario.SetInitialState()`, `Point.SetY()`, `Storm.CalcOutages()` |
| UC3: Assign Crew | When user chooses to send a crew to storm site, determine cost rate of crew | `GameManager.ScenarioUpdate()`, `Scenario.GetInitialCrews()`, `Crew.CalcRate()`, `Point.SetX()`, `Point.SetY()` |
| UC4: Update Sim | Update simulation frame by frame, keeping track of restoration %, as well as live updates on crew rate, location, and availability | `GameManager.ScenarioUpdate()`, `GameManager.CalcTotalPercent()`, `Crew.CalcRate()`, `Crew.MoveCrew()`, `Crew.ChangeAvailability()` |
| UC5: Calculate Cost | During Sim Update, Keep track of all currently-in-use crews and their rate to be recorded for leaderboard | `GameManager.ScenarioUpdate()`, `Crew.CalcRate()` |
| UC6: End Restoration | Once Restoration is complete (Total percent = 100%), send sim run info (Resources, restoration time, etc) to be recorded in leaderboard | `GameManager.ScenarioEnd()`, `GameManager.CalcTotalPercent()`, `submitLeaderboardScore()` |
| UC7: Record Leaderboard | Upon simulation end, take returned sim run info, and send it to the scenario's leaderboard database | `submitLeaderboardScore()` |
| UC8: View Leaderboard | Retrieve the scenario's leaderboard and display to user (title screen) | `loadAllScenariosFromDB()` |
| UC9: Route Crew | When a crew is sent, or re-sent, to a storm site, request a road route from the server, falling back to a straight line, and work out the travel time | `fetchRoute()`, `travelMsFor()` |
| UC10: Crew Travel | While a crew travels, draw its route on the map, move its marker along the route, and start restoration when it arrives | `positionAlong()` |
| UC11: Pop-up Outage | As a main storm passes 25%, 50% and 75% restored, roll for a pop-up outage near it, add it to the map and alert the player | `GameManager.ScenarioUpdate()`, `OutageDiscovery.discoverOutages()` |
| UC12: New Main Storm | When a main storm reaches 75% restored, spawn a new storm from the storm pool, waiting if 4 are already active | `GameManager.ScenarioUpdate()`, `MainStormGenerator.generateStorms()` |

### Use Cases in Code

The design methods above are mostly not what the game calls. This table shows where each use case actually happens.

| Use Case | In Code | Differences |
|---|---|---|
| UC1: Load Scenario | [App.tsx:12-13](../src/App.tsx#L12-L13), [ScenarioRepo.server.ts:125-157](../src/lib/ScenarioRepo.server.ts#L125-L157), [ScenarioRepo.server.ts:14-123](../src/lib/ScenarioRepo.server.ts#L14-L123) | The scenario is chosen by `SCENARIO_NAME` in `.env`. |
| UC2: Start Simulation | [Simulation.tsx:41-53](../src/Simulation.tsx#L41-L53) (initial storms and crews), [Simulation.tsx:203-204](../src/Simulation.tsx#L203-L204) | Starts on the first crew assignment. The saved initial state is never loaded. |
| UC3: Assign Crew | [Simulation.tsx:135](../src/Simulation.tsx#L135), [Simulation.tsx:217](../src/Simulation.tsx#L217) (road route, [FR-5A](#fr-5-crew-routing)), [Simulation.tsx:232-244](../src/Simulation.tsx#L232-L244) (arrival, [FR-5D](#fr-5-crew-routing)), [BasicCrewAssignment.ts:7](../src/simulation/BasicCrewAssignment.ts#L7), [CrewReassignment.ts:8](../src/simulation/CrewReassignment.ts#L8) | Crews drive to the storm along a road route before they start work; see UC9 and UC10. |
| UC4: Update Sim | [Simulation.tsx:263-299](../src/Simulation.tsx#L263-L299), [GameManager.ts:37-122](../src/classes/GameManager.ts#L37-L122), [OutageDiscovery.ts:14](../src/simulation/OutageDiscovery.ts#L14), [MainStormGenerator.ts:20](../src/simulation/MainStormGenerator.ts#L20) | Each update also runs UC10, UC11 and UC12. |
| UC5: Calculate Cost | [GameManager.ts:74-77](../src/classes/GameManager.ts#L74-L77) | Doesn't use `Crew.calcRate`. |
| UC6: End Restoration | [GameManager.ts:119-121](../src/classes/GameManager.ts#L119-L121), [Simulation.tsx:944-999](../src/Simulation.tsx#L944-L999) (results screen) | Ends after 300 s, not at 100% restoration. |
| UC7: Record Leaderboard | [Simulation.tsx:421-462](../src/Simulation.tsx#L421-L462), [DatabaseUtil.server.ts:47-164](../src/lib/DatabaseUtil.server.ts#L47-L164) | Keeps only the top 5. |
| UC8: View Leaderboard | [App.tsx:17-19](../src/App.tsx#L17-L19), [Leaderboard.tsx:8-28](../src/Leaderboard.tsx#L8-L28) | |
| UC9: Route Crew | [Simulation.tsx:185-188](../src/Simulation.tsx#L185-L188) (start position), [Simulation.tsx:208-223](../src/Simulation.tsx#L208-L223) (route request, stale responses, travel time), [routing.server.ts:49-89](../src/lib/routing.server.ts#L49-L89) (`fetchRoute`), [RouteMath.ts:26-31](../src/simulation/RouteMath.ts#L26-L31) (`travelMsFor`) | New; not in the source documents ([FR-5](#fr-5-crew-routing)). |
| UC10: Crew Travel | [Simulation.tsx:312-334](../src/Simulation.tsx#L312-L334) (marker animation), [Simulation.tsx:801-812](../src/Simulation.tsx#L801-L812) (route line), [Simulation.tsx:232-244](../src/Simulation.tsx#L232-L244) (arrival), [RouteMath.ts:33-73](../src/simulation/RouteMath.ts#L33-L73) (`positionAlong`) | New; not in the source documents ([FR-5](#fr-5-crew-routing)). |
| UC11: Pop-up Outage | [GameManager.ts:95-100](../src/classes/GameManager.ts#L95-L100), [OutageDiscovery.ts:14-65](../src/simulation/OutageDiscovery.ts#L14-L65) (`discoverOutages`), [Simulation.tsx:281-290](../src/Simulation.tsx#L281-L290) (detects new outages), [Simulation.tsx:738-769](../src/Simulation.tsx#L738-L769) (alert) | New; not in the source documents ([FR-6](#fr-6-pop-up-outages-and-new-storms)). |
| UC12: New Main Storm | [GameManager.ts:102-113](../src/classes/GameManager.ts#L102-L113), [MainStormGenerator.ts:20-64](../src/simulation/MainStormGenerator.ts#L20-L64) (`generateStorms`), [StormPool.ts:11-149](../src/simulation/StormPool.ts#L11-L149) (pool) | New; not in the source documents ([FR-6](#fr-6-pop-up-outages-and-new-storms)). |

### Design Principles (SOLID)

| Use Case | Single Responsibility | Open-Close |
|---|---|---|
| UC1: Load Scenario | ✓ | other "game modes" |
| UC2: Start Sim | *set up things for UC4 | other "game modes" |
| UC3: Assign crew | ✓ | personalized crew |
| UC4: Update Sim | *likely should be composed of other functions | random event capability |
| UC5: Calculate Cost | ✓ | cost calculation based on other variables |
| UC6: End Restoration | *should just clean up and change game state | changeable victory condition |
| UC7: Record Leaderboard | ✓ | alternate leaderboards |
| UC8: View Leaderboard | ✓ | alternate leaderboards |
| UC9: Route Crew | ✓ (`fetchRoute` only fetches a route, with its fallback built in) | other routing servers or travel modes |
| UC10: Crew Travel | *the animation and arrival timers live in the Simulation component; only `positionAlong` is separate | different vehicles or travel speeds |
| UC11: Pop-up Outage | ✓ (`OutageDiscovery` class) | different milestones, odds or caps |
| UC12: New Main Storm | ✓ (`MainStormGenerator` class) | other storm pools or map regions |

UC9–UC12 were assessed in this file, not taken from the spreadsheet.

---

## Traceability Matrices

These two matrices mirror the ones in *Traceability tables Final.xlsx*.

### Requirements to Use Cases

The spreadsheet's Requirements sheet, with these changes:
- The labels match this file's requirement wording, including the single-scenario revisions.
- FR-1E and FR-3C have no rows in the spreadsheet. Their use cases were assigned in this file.
- The FR-5 and FR-6 rows (in italics) are not in the spreadsheet. They use the traced use cases assigned in this file.
- The UC9–UC12 columns are not in the spreadsheet. They are the use cases added for FR-5 and FR-6.

| Requirement | UC1: Load Scenario | UC2: Start Sim | UC3: Assign Crew | UC4: Update Sim | UC5: Calculate Cost | UC6: End Restoration | UC7: Record Leaderboard | UC8: View Leaderboard | UC9: Route Crew | UC10: Crew Travel | UC11: Pop-up Outage | UC12: New Main Storm |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| FR-1A: Run sim | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | | | | | | |
| FR-1B: Single scenario | ✓ | | | | | | | | | | | |
| FR-1C: Scenario leaderboard | | | | | | ✓ | ✓ | ✓ | | | | |
| FR-1D: Budget tracking | | | ✓ | ✓ | ✓ | | | | | | | |
| FR-1E: Assign crews | | | ✓ | | | | | | | | | |
| FR-2A: Leaderboard data | | | | | | | ✓ | ✓ | | | | |
| FR-2B: Leaderboard entry stats | | | | | | ✓ | ✓ | | | | | |
| FR-2C: Name grabbing | | | | | | ✓ | ✓ | | | | | |
| FR-2D: Single leaderboard display | | ✓ | | | | | | ✓ | | | | |
| FR-2E: Scenario database | ✓ | | ✓ | | | | | ✓ | | | | |
| FR-3A: Crew cost and position | | | ✓ | ✓ | ✓ | | | | | | | |
| FR-3B: Storm size and position | | | ✓ | ✓ | ✓ | | | | | | | |
| FR-3C: Budget calculation | | | | ✓ | | | ✓ | | | | | |
| FR-4A: Tutorial | | ✓ | | | | | | | | | | |
| *FR-5A: Road route request* | | | ✓ | | | | | | ✓ | | | |
| *FR-5B: Travel time* | | | ✓ | ✓ | | | | | ✓ | ✓ | | |
| *FR-5C: Route drawing and animation* | | | | ✓ | | | | | | ✓ | | |
| *FR-5D: Work starts on arrival* | | | ✓ | ✓ | | | | | | ✓ | | |
| *FR-5E: Reroute on reassignment* | | | ✓ | | | | | | ✓ | | | |
| *FR-5F: Straight-line fallback* | | | ✓ | | | | | | ✓ | | | |
| *FR-6A: Pop-up outage rolls* | | | | ✓ | | | | | | | ✓ | |
| *FR-6B: Pop-up outage size and position* | | | | ✓ | | | | | | | ✓ | |
| *FR-6C: Pop-up outage cap* | | | | ✓ | | | | | | | ✓ | |
| *FR-6D: Pop-up outage display* | | | | ✓ | | | | | | | ✓ | |
| *FR-6E: New main storms* | | | | ✓ | | | | | | | | ✓ |
| *FR-6F: Main storm cap* | | | | ✓ | | | | | | | | ✓ |
| *FR-6G: No pop-ups from pop-ups* | | | | ✓ | | | | | | | ✓ | ✓ |

### Use Cases to Class Methods

The spreadsheet's Design sheet, with the design methods that were never implemented removed. Two methods were replaced by server functions in DatabaseUtil.server.ts that do the same job:
- Scenario loading is replaced by `loadAllScenariosFromDB` ([DatabaseUtil.server.ts:167-205](../src/lib/DatabaseUtil.server.ts#L167-L205)).
- `addLeaderboardRecord` is replaced by `submitLeaderboardScore` ([DatabaseUtil.server.ts:47-164](../src/lib/DatabaseUtil.server.ts#L47-L164)).

`Crew.CalcRate`, `Crew.MoveCrew`, `Crew.ChangeAvailability`, `Scenario.SetInitialState`, `Scenario.GetInitialCrews`, `Point.SetX`, `Point.SetY` and `Storm.CalcOutages` exist but aren't called during play.

The last five columns and the UC9–UC12 rows are not in the spreadsheet. They were added for FR-5 and FR-6.

See [Use Cases in Code](#use-cases-in-code) for where each use case is actually implemented.

| Use Case | DatabaseUtil.server<br>loadAllScenariosFromDB | DatabaseUtil.server<br>submitLeaderboardScore | GameManager<br>ScenarioStart | GameManager<br>ScenarioUpdate | GameManager<br>ScenarioEnd | GameManager<br>CalcTotalPercent | Scenario<br>SetInitialState | Scenario<br>GetInitialCrews | Crew<br>CalcRate | Crew<br>MoveCrew | Crew<br>ChangeAvailability | Point<br>SetX | Point<br>SetY | Storm<br>CalcOutages | routing.server<br>fetchRoute | RouteMath<br>travelMsFor | RouteMath<br>positionAlong | OutageDiscovery<br>discoverOutages | MainStormGenerator<br>generateStorms |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| UC1: Load Scenario | ✓ | | | | | | | | | | | | | | | | | | |
| UC2: Start Sim | | | ✓ | | | | ✓ | | | | | | ✓ | ✓ | | | | | |
| UC3: Assign Crew | | | | ✓ | | | | ✓ | ✓ | | | ✓ | ✓ | | | | | | |
| UC4: Update Sim | | | | ✓ | | ✓ | | | ✓ | ✓ | ✓ | | | | | | | | |
| UC5: Calculate Cost | | | | ✓ | | | | | ✓ | | | | | | | | | | |
| UC6: End Restoration | | ✓ | | | ✓ | ✓ | | | | | | | | | | | | | |
| UC7: Record Leaderboard | | ✓ | | | | | | | | | | | | | | | | | |
| UC8: View Leaderboard | ✓ | | | | | | | | | | | | | | | | | | |
| UC9: Route Crew | | | | | | | | | | | | | | | ✓ | ✓ | | | |
| UC10: Crew Travel | | | | | | | | | | | | | | | | | ✓ | | |
| UC11: Pop-up Outage | | | | ✓ | | | | | | | | | | | | | | ✓ | |
| UC12: New Main Storm | | | | ✓ | | | | | | | | | | | | | | | ✓ |

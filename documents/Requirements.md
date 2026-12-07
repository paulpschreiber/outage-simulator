# Outage Simulator: Requirements

This document combines the requirements from three source documents in this folder:

- **Final Report CS 4900.docx**: functional and non-functional requirements, restraints, and class design
- **TestCases.docx**: class-level requirements and unit test cases
- **Traceability tables Final.xlsx**: requirement → use case → design method traceability

Requirement text is copied word for word from the sources, except where noted under [Scope Decision: Single Scenario](#scope-decision-single-scenario) and [Architecture Decision](#architecture-decision-vite-server-actions-react-and-docker-compose).

FR-5 (Crew Routing) and FR-6 (Pop-up Outages and New Storms) are not in the source documents. They were added to cover features built since.

Each requirement has an *In code* line linking to the lines that implement it. Where the code only partly meets a requirement, or differs from it, a short note in brackets says how. "Not in code" means nothing in the repository implements it.

---

## Scope Decision: Single Scenario

The project has been scoped down to **one storm scenario** instead of multiple selectable scenarios. As a result:

- There is no scenario selection step; the simulation always loads the one scenario.
- There is one leaderboard, belonging to that scenario, instead of one leaderboard per scenario.
- The scenario database holds the single static scenario.

The affected requirements (FR-1A, FR-1B, FR-1C, FR-2A, FR-2B, FR-2E) and use cases (UC1, UC7, UC8) have been revised below. Each revised requirement keeps its original wording in an *Originally* note.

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
  - *In code:* [App.tsx:42](../src/App.tsx#L42) (`/app` route), [Simulation.tsx:29](../src/Simulation.tsx#L29) (simulation screen), [GameManager.ts:31-34](../src/classes/GameManager.ts#L31-L34) (`scenarioStart`)
- **FR-1B:** The system shall have a single storm scenario based on past storms in history.
  - *Originally:* The system shall have different selectable storm scenarios based on past storms in history, similar to a difficulty level in a game.
  - *Traced use cases:* UC1
  - *In code:* [App.tsx:11-15](../src/App.tsx#L11-L15) (picks "Full Class Test Scenario" by name), [test_data.json:6-8](../src/scripts/test_data.json#L6-L8) (scenario data) *(an empty second scenario is still seeded at [test_data.json:2-5](../src/scripts/test_data.json#L2-L5))*
- **FR-1C:** The scenario shall have a leaderboard for lowest cost in terms of money spent and fastest complete restoration in a unit of minutes.
  - *Originally:* Each scenario shall have its own leaderboard for lowest cost in terms of money spent and fastest complete restoration in a unit of minutes.
  - *Traced use cases:* UC6, UC7, UC8
  - *In code:* [SimulationScoring.ts:5-15](../src/simulation/SimulationScoring.ts#L5-L15) (score formula), [DatabaseUtil.server.ts:29-44](../src/lib/DatabaseUtil.server.ts#L29-L44) (load leaderboard) *(ranks one combined score of customers restored and cost, not cost and restoration time separately)*
- **FR-1D:** During simulation, Users shall keep track of a budget and allocated resources, attempting to minimize costs and time for a complete storm restoration.
  - *Traced use cases:* UC3, UC4, UC5
  - *In code:* [GameManager.ts:74-77](../src/classes/GameManager.ts#L74-L77) (adds cost each tick), [Simulation.tsx:86-89](../src/Simulation.tsx#L86-L89) (live score), [Simulation.tsx:668-690](../src/Simulation.tsx#L668-L690) (operating cost display) *(tracks money spent; there is no budget limit)*
- **FR-1E:** During Simulation, Users shall assign outage teams to locations to restore storms.
  - *Traced use cases:* Not traced
  - *In code:* [Simulation.tsx:131](../src/Simulation.tsx#L131) (`assignCrewToStorm`), [Simulation.tsx:572-578](../src/Simulation.tsx#L572-L578) (storm dropdown), [BasicCrewAssignment.ts:7-54](../src/simulation/BasicCrewAssignment.ts#L7-L54), [CrewReassignment.ts:8-58](../src/simulation/CrewReassignment.ts#L8-L58) *(the FR-1E comment at [Crew.ts:26](../src/classes/Crew.ts#L26) is on `moveCrew`, which the game never calls)*

### FR-2 Data Handling

- **FR-2A:** The system shall maintain a single leaderboard for the storm scenario.
  - *Originally:* The system shall maintain a separate leaderboard for each storm scenario.
  - *Traced use cases:* UC7, UC8
  - *In code:* [database.json:11-17](../src/scripts/database.json#L11-L17) (`leaderboard_entry` table), [tScenario.ts:7](../src/schemas/tScenario.ts#L7) (scenario's `leaderboard_id`), [App.tsx:20-22](../src/App.tsx#L20-L22) (loads the scenario's leaderboard)
- **FR-2B:** Each leaderboard entry shall contain total resources used and total restoration time for the scenario along with a corresponding name.
  - *Originally:* Each leaderboard entry shall contain total resources used and total restoration time for each scenario along with a corresponding name.
  - *Traced use cases:* UC6, UC7
  - *In code:* [LeaderboardEntry.ts:3-4](../src/classes/LeaderboardEntry.ts#L3-L4), [tLeaderboardEntry.ts:4-9](../src/schemas/tLeaderboardEntry.ts#L4-L9) *(an entry stores only `name` and `score`; a type with `restorationTime` and `resourcesUsed` exists at [Scenario.ts:4-8](../src/classes/Scenario.ts#L4-L8) but is unused)*
- **FR-2C:** Upon the end of the simulation, the server shall ask the user for their name, to be recorded and used for a leaderboard entry.
  - *Traced use cases:* UC6, UC7
  - *In code:* [Simulation.tsx:364-414](../src/Simulation.tsx#L364-L414) (checks whether the score qualifies), [Simulation.tsx:1000-1002](../src/Simulation.tsx#L1000-L1002) (name input), [Simulation.tsx:417-458](../src/Simulation.tsx#L417-L458) (submits it), [DatabaseUtil.server.ts:47-164](../src/lib/DatabaseUtil.server.ts#L47-L164) (`submitLeaderboardScore`) *(asks only when the score makes the top 5; the comment at [GameManager.ts:124](../src/classes/GameManager.ts#L124) still says this is not done)*
- **FR-2D:** Two leaderboards shall be displayed to all users at the beginning of the simulation that ranks users based total resources and total restoration time.
  - *Traced use cases:* UC2, UC8
  - *In code:* [Leaderboard.tsx:8-28](../src/Leaderboard.tsx#L8-L28) (title-screen list), [App.tsx:41](../src/App.tsx#L41) *(one top-5 list ranked by score, not two)*
- **FR-2E:** The system shall maintain a database containing the static storm scenario.
  - *Originally:* The system shall maintain a database of static storm scenarios.
  - *Traced use cases:* UC1, UC3, UC8
  - *In code:* [database.json:4-51](../src/scripts/database.json#L4-L51) (tables), [setup_db.ts:106-160](../src/scripts/setup_db.ts#L106-L160) (seeds the scenario), [DatabaseUtil.server.ts:167-205](../src/lib/DatabaseUtil.server.ts#L167-L205) (`loadAllScenariosFromDB`) *(storms spawned during play come from the hard-coded [StormPool.ts:11](../src/simulation/StormPool.ts#L11), not the database)*

### FR-3 Calculations

- **FR-3A:** The system shall keep track of the cost to deploy and position of each crew.
  - *Traced use cases:* UC3, UC4, UC5
  - *In code:* [Crew.ts:5-7](../src/classes/Crew.ts#L5-L7) (`location`, `efficiency`, `cost`), [Point.ts:5-10](../src/classes/Point.ts#L5-L10)
- **FR-3B:** The system shall keep track of the size and position of a storm.
  - *Traced use cases:* UC3, UC4, UC5 (see [Traceability Notes](#traceability-notes))
  - *In code:* [Storm.ts:5](../src/classes/Storm.ts#L5) (`size`), [Storm.ts:8](../src/classes/Storm.ts#L8) (`center`), [Simulation.tsx:844-852](../src/Simulation.tsx#L844-L852) (drawn as a circle)
- **FR-3C:** The system shall perform calculations based on FR-3A and FR-3B to add to the budget tracked by a given simulation instance.
  - *Traced use cases:* Not traced
  - *In code:* [GameManager.ts:74-77](../src/classes/GameManager.ts#L74-L77) (adds `crew.cost / 30` per working crew each tick) *(uses crew cost only; travel isn't charged and [Crew.calcRate](../src/classes/Crew.ts#L21-L23) is unused)*

### FR-4 Learnability

- **FR-4A:** The system shall display a pop-up page before the simulation starts explaining how to use the simulation, such as how to send a crew to a storm site.
  - *Traced use cases:* UC2
  - *In code:* [Tutorial.tsx:6-38](../src/Tutorial.tsx#L6-L38), [App.tsx:43](../src/App.tsx#L43) (`/tutorial` route), [Leaderboard.tsx:40](../src/Leaderboard.tsx#L40) (link from title screen) *(a separate page, not a pop-up before the simulation)*

### FR-5 Crew Routing

*Added after the source documents, to cover the OSRM routing built since. The code marks these points with `FR-5` comments.*

- **FR-5A:** When a crew is assigned to a storm, the system shall request a road route from the crew's current position to the storm site from an OSRM routing server. The request shall run on the server and reject invalid coordinates.
  - *Traced use cases:* UC3
  - *In code:* [Simulation.tsx:212-213](../src/Simulation.tsx#L212-L213) (route request), [routing.server.ts:49-89](../src/lib/routing.server.ts#L49-L89) (`fetchRoute`), [routing.server.ts:38-47](../src/lib/routing.server.ts#L38-L47) (`isLatLng`) *(no tests for `fetchRoute`)*
- **FR-5B:** Travel time shall scale with OSRM's estimated driving time: one hour of driving takes 30 game seconds, clamped between 1 and 60 seconds.
  - *Traced use cases:* UC3, UC4
  - *In code:* [RouteMath.ts:3-7](../src/simulation/RouteMath.ts#L3-L7) (constants), [RouteMath.ts:26-31](../src/simulation/RouteMath.ts#L26-L31) (`travelMsFor`); tests in [RouteMath.test.ts:11-23](../src/tests/RouteMath.test.ts#L11-L23)
- **FR-5C:** While a crew travels, the system shall draw its route on the map and move its marker along the route.
  - *Traced use cases:* UC4
  - *In code:* [Simulation.tsx:780-791](../src/Simulation.tsx#L780-L791) (route line), [Simulation.tsx:308-330](../src/Simulation.tsx#L308-L330) (marker animation), [RouteMath.ts:33-73](../src/simulation/RouteMath.ts#L33-L73) (`positionAlong`); tests in [RouteMath.test.ts:25-85](../src/tests/RouteMath.test.ts#L25-L85)
- **FR-5D:** A crew shall start restoring a storm only once it arrives.
  - *Traced use cases:* UC3, UC4
  - *In code:* [Simulation.tsx:228-240](../src/Simulation.tsx#L228-L240) (arrival timer)
- **FR-5E:** A crew reassigned while travelling shall be rerouted from its current on-screen position, and its old route shall be dropped.
  - *Traced use cases:* UC3
  - *In code:* [Simulation.tsx:181-184](../src/Simulation.tsx#L181-L184) (start position), [Simulation.tsx:204-217](../src/Simulation.tsx#L204-L217) (drops the old route and ignores stale responses)
- **FR-5F:** If OSRM is not configured or cannot be reached, crews shall travel in a straight line at 60 km/h.
  - *Traced use cases:* UC3
  - *In code:* [routing.server.ts:30-36](../src/lib/routing.server.ts#L30-L36) (`straightLineRoute`), [routing.server.ts:57-59](../src/lib/routing.server.ts#L57-L59) and [routing.server.ts:84-87](../src/lib/routing.server.ts#L84-L87) (fallbacks), [RouteMath.ts:9-10](../src/simulation/RouteMath.ts#L9-L10) (fallback speed) *(no tests)*

### FR-6 Pop-up Outages and New Storms

*Added after the source documents, to cover the dynamic storms built since. The code marks these points with `FR-6` comments.*

- **FR-6A:** When a main storm passes 25%, 50% and 75% restored, the system shall roll once at each mark for a pop-up outage. The chance shall equal the storm's damage value.
  - *Traced use cases:* UC4
  - *In code:* [OutageDiscovery.ts:5-6](../src/simulation/OutageDiscovery.ts#L5-L6) (milestones), [OutageDiscovery.ts:35-62](../src/simulation/OutageDiscovery.ts#L35-L62) (rolls), [GameManager.ts:95-100](../src/classes/GameManager.ts#L95-L100) (called each tick) *(no tests for `OutageDiscovery`)*
- **FR-6B:** A pop-up outage shall affect 5–20% of its parent storm's initial population. Its radius shall be 15% of the parent's, kept between 500 m and 5,000 m, and it shall appear just outside the parent's circle.
  - *Traced use cases:* UC4
  - *In code:* [OutageDiscovery.ts:66-104](../src/simulation/OutageDiscovery.ts#L66-L104) (`generateOutage`)
- **FR-6C:** No more than 4 unrestored pop-up outages shall exist at once.
  - *Traced use cases:* UC4
  - *In code:* [OutageDiscovery.ts:7-8](../src/simulation/OutageDiscovery.ts#L7-L8) (cap), [OutageDiscovery.ts:17-21](../src/simulation/OutageDiscovery.ts#L17-L21) (count), [OutageDiscovery.ts:47-50](../src/simulation/OutageDiscovery.ts#L47-L50) (check)
- **FR-6D:** The system shall alert the player to each new pop-up outage. Pop-up outages shall be shown as dashed amber circles on the map, labelled "Additional Outage" in the sidebar, and listed in their own group in the crew dropdown. Restored pop-up outages shall be hidden from the sidebar.
  - *Traced use cases:* UC4
  - *In code:* [Simulation.tsx:277-286](../src/Simulation.tsx#L277-L286) (detects new outages), [Simulation.tsx:717-748](../src/Simulation.tsx#L717-L748) (alert), [Simulation.tsx:837-852](../src/Simulation.tsx#L837-L852) (map circles), [Simulation.tsx:491-503](../src/Simulation.tsx#L491-L503) (sidebar label), [Simulation.tsx:470-471](../src/Simulation.tsx#L470-L471) (hides restored ones), [Simulation.tsx:592-609](../src/Simulation.tsx#L592-L609) (dropdown group)
- **FR-6E:** When a main storm reaches 75% restored, the system shall spawn a new main storm from a predefined pool of Michigan storms. A pool storm shall not repeat until the whole pool has been used.
  - *Traced use cases:* UC4
  - *In code:* [MainStormGenerator.ts:30-37](../src/simulation/MainStormGenerator.ts#L30-L37) (75% trigger), [MainStormGenerator.ts:66-97](../src/simulation/MainStormGenerator.ts#L66-L97) (`createRandomStorm`), [StormPool.ts:11-149](../src/simulation/StormPool.ts#L11-L149) (pool), [GameManager.ts:102-113](../src/classes/GameManager.ts#L102-L113) (called each tick); tests in [MainStormGenerator.test.ts](../src/tests/MainStormGenerator.test.ts)
- **FR-6F:** No more than 4 unrestored main storms shall exist at once. Further spawns shall wait until there is room.
  - *Traced use cases:* UC4
  - *In code:* [MainStormGenerator.ts:8-15](../src/simulation/MainStormGenerator.ts#L8-L15) (cap and queue), [MainStormGenerator.ts:40-61](../src/simulation/MainStormGenerator.ts#L40-L61) (spawn loop); tests in [MainStormGenerator.test.ts](../src/tests/MainStormGenerator.test.ts)
- **FR-6G:** Pop-up outages shall not create further pop-up outages or new main storms.
  - *Traced use cases:* UC4
  - *In code:* [OutageDiscovery.ts:24-27](../src/simulation/OutageDiscovery.ts#L24-L27), [MainStormGenerator.ts:25-28](../src/simulation/MainStormGenerator.ts#L25-L28); tests in [MainStormGenerator.test.ts](../src/tests/MainStormGenerator.test.ts)

---

## Non-Functional Requirements

### NF-1 Platform

- **NF-1A:** The frontend application shall be implemented using React and the Leaflet Javascript Library, with a backend using Vite server actions.
  - *Originally:* The frontend application shall be implemented using React and the Leaflet Javascript Library, with a backend using the python library "Flask".
  - *In code:* [package.json:16-22](../package.json#L16-L22) (React, Leaflet, react-leaflet), [Simulation.tsx:773](../src/Simulation.tsx#L773) (`MapContainer`), [vite.config.ts:4-8](../vite.config.ts#L4-L8) (server actions plugin), [DatabaseUtil.server.ts](../src/lib/DatabaseUtil.server.ts) and [routing.server.ts](../src/lib/routing.server.ts) (server actions)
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
  - *In code:* [docker-compose.yml:52-65](../docker-compose.yml#L52-L65) (`OSRM_REGION` sets the road map) *(still hard-coded to Michigan: map centre at [Simulation.tsx:31-33](../src/Simulation.tsx#L31-L33), storm pool at [StormPool.ts:11](../src/simulation/StormPool.ts#L11))*

---

## Restraints

### R-1 Hardware Requirements

- The backend server shall require a minimum of 2GB RAM and 2 CPU cores.
  - *In code:* Not in code *(the main `web` process, which serves the app and runs the server actions, is light and fits within 2GB RAM and 2 CPU cores. OSRM needs much more than 2GB of memory: the [README](../README.md#L41) says preparing the Midwest road data takes several GB. Hosting OSRM therefore needs a larger machine, or a separate one.)*

### R-2 Data

- The data used to make the simulation shall be entirely fictional and only represent a theoretical scenario as to not require the use of any sensitive customer information.
  - *In code:* [test_data.json](../src/scripts/test_data.json), [StormPool.ts:11-149](../src/simulation/StormPool.ts#L11-L149) (made-up storms and crews)

---

## Use Cases

| Use Case | Description | Design Methods |
|---|---|---|
| UC1: Load Scenario | Setup the scenario: Load the scenario from the database, get the scenario's storm data | `GameManager.LoadScenarioFromDataBase()`, `Scenario.GetStormUsed()` |
| UC2: Start Simulation | Initialize values given the scenario, determine the location of crews around the map, and determine the number of outages from the storm | `GameManager.ScenarioStart()`, `Scenario.SetInitialState()`, `Point.SetY()`, `Storm.CalcOutages()` |
| UC3: Assign Crew | When user chooses to send a crew to storm site, determine cost rate of crew | `GameManager.ScenarioUpdate()`, `Scenario.GetInitialCrews()`, `Crew.CalcRate()`, `Point.SetX()`, `Point.SetY()` |
| UC4: Update Sim | Update simulation frame by frame, keeping track of restoration %, as well as live updates on crew rate, location, and availability | `GameManager.ScenarioUpdate()`, `GameManager.CalcTotalPercent()`, `Crew.CalcRate()`, `Crew.MoveCrew()`, `Crew.ChangeAvailability()` |
| UC5: Calculate Cost | During Sim Update, Keep track of all currently-in-use crews and their rate to be recorded for leaderboard | `GameManager.ScenarioUpdate()`, `Crew.CalcRate()` |
| UC6: End Restoration | Once Restoration is complete (Total percent = 100%), send sim run info (Resources, restoration time, etc) to be recorded in leaderboard | `GameManager.ScenarioEnd()`, `GameManager.CalcTotalPercent()`, `Scenario.AddLeaderboardRecord()` |
| UC7: Record Leaderboard | Upon simulation end, take returned sim run info, and send it to the scenario's leaderboard database | `Scenario.AddLeaderboardRecord()` |
| UC8: View Leaderboard | Retrieve the scenario's leaderboard and display to user (title screen) | `GameManager.LoadScenarioFromDataBase()` |

### Use Cases in Code

The design methods above are mostly not what the game calls. This table shows where each use case actually happens.

| Use Case | In Code | Differences |
|---|---|---|
| UC1: Load Scenario | [App.tsx:11-15](../src/App.tsx#L11-L15), [DatabaseUtil.server.ts:167-205](../src/lib/DatabaseUtil.server.ts#L167-L205) | `GameManager.loadScenarioFromDataBase` doesn't exist. [ScenarioRepo.ts:14](../src/lib/ScenarioRepo.ts#L14) `loadScenarioByID` exists but is unused. |
| UC2: Start Simulation | [Simulation.tsx:40-52](../src/Simulation.tsx#L40-L52) (initial storms and crews), [Simulation.tsx:199-200](../src/Simulation.tsx#L199-L200) | Starts on the first crew assignment. The saved initial state is never loaded. |
| UC3: Assign Crew | [Simulation.tsx:131](../src/Simulation.tsx#L131), [Simulation.tsx:213](../src/Simulation.tsx#L213) (road route, [FR-5A](#fr-5-crew-routing)), [Simulation.tsx:228-240](../src/Simulation.tsx#L228-L240) (arrival, [FR-5D](#fr-5-crew-routing)), [BasicCrewAssignment.ts:7](../src/simulation/BasicCrewAssignment.ts#L7), [CrewReassignment.ts:8](../src/simulation/CrewReassignment.ts#L8) | Crews drive to the storm along a road route before they start work (FR-5). |
| UC4: Update Sim | [Simulation.tsx:259-295](../src/Simulation.tsx#L259-L295), [GameManager.ts:37-122](../src/classes/GameManager.ts#L37-L122), [OutageDiscovery.ts:14](../src/simulation/OutageDiscovery.ts#L14), [MainStormGenerator.ts:20](../src/simulation/MainStormGenerator.ts#L20) | Also adds pop-up outages and new storms ([FR-6](#fr-6-pop-up-outages-and-new-storms)) and animates travelling crews (FR-5C). |
| UC5: Calculate Cost | [GameManager.ts:74-77](../src/classes/GameManager.ts#L74-L77) | Doesn't use `Crew.calcRate`. |
| UC6: End Restoration | [GameManager.ts:119-121](../src/classes/GameManager.ts#L119-L121), [Simulation.tsx:909-964](../src/Simulation.tsx#L909-L964) (results screen) | Ends after 300 s, not at 100% restoration. |
| UC7: Record Leaderboard | [Simulation.tsx:417-458](../src/Simulation.tsx#L417-L458), [DatabaseUtil.server.ts:47-164](../src/lib/DatabaseUtil.server.ts#L47-L164) | Keeps only the top 5. `Scenario.addLeaderboardRecord` doesn't exist. |
| UC8: View Leaderboard | [App.tsx:20-22](../src/App.tsx#L20-L22), [Leaderboard.tsx:8-28](../src/Leaderboard.tsx#L8-L28) | |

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

---

## Class-Level Requirements & Test Cases

### Point

*Used to keep track of positions of crews and outages.*

*In code:* [Point.ts](../src/classes/Point.ts), tests in [Point.test.ts](../src/tests/Point.test.ts)

**Attributes**
- X: float
- Y: float

**Functions**
- `setX(float) -> void`, `setY(float) -> void`
  - Each of these functions shall take a float value and set the x or y attribute inside of the class.

**Test Cases**
- **Test zero case**
  - X, Y, are initialized to 0 by default
  - Assert that point.x and point.y are equal to 0.0
- **Test setX**
  - Input to function SetX is 2.2
  - Assert that point.x is equal to 2.2
- **Test setY**
  - Input to function SetY is 3.6
  - Assert that point.y is equal to 3.6
- **Test setBoth**
  - Input to function SetX is 2.8
  - Input to function SetY is 3.1
  - Assert that point.x is equal to 2.8
  - Assert that point.y is equal to 3.1

### Crew

*A representation of an outage crew, which reduces an outage percent based on the efficiency attribute. A crew is located at a Point and takes time to travel from Point to Point, and has a cost rate of $ per minute when active.*

*In code:* [Crew.ts](../src/classes/Crew.ts): `calcRate` [L21](../src/classes/Crew.ts#L21), `moveCrew` [L27](../src/classes/Crew.ts#L27), `changeAvailability` [L32](../src/classes/Crew.ts#L32); tests in [Crew.test.ts](../src/tests/Crew.test.ts). *(The three methods are only called by tests; cost is charged per simulated hour, not per minute.)*

**Attributes**
- Location : Point(x, y)
- Efficiency : int
- Cost : float
- isAvailable : boolean

**Functions**
- `calcRate(time: float) -> float`
  - Uses a formula Cost * time active to calculate the total cost of the crew over an active time.
- `moveCrew(moveTo: Point) -> void`
  - Moves the crew to the given Point over an amount of time calculated based on distance.
- `changeAvailability(boolean) -> void`
  - Sets the isAvailable attribute based on the given boolean.

**Test Cases**
- **Test Default Crew list**
  - All attributes initialized to 0 (default)
  - Crew.location(x, y) = (0.0, 0.0)
  - Crew.efficiency = 0
  - Crew.cost = 0.0
  - Crew.IsAvailable = True
  - Assert that Crew.Location.x == 0.0
  - Assert that Crew.Location.y == 0.0
  - Assert that crew.efficiency == 0
  - Assert that Crew.cost == 0.0
  - Assert that Crew.Isavailable == True
- **Test calcRate**
  - Input to Crew.cost = 25.0
  - Call calcRate with argument 10.0 (time)
  - Assert that result == 25 * 10 == 250
- **Test moveCrew**
  - Set Destination.setX(42)
  - Set Destination.setY(-38)
  - Call moveCrew(Destination)
  - Assert that Crew.location.x == 42
  - Assert that Crew.location.y == -38
  - Assert that Crew.location == (42, -38)
- **TestChangeAvailability**
  - Input crew.changeAvailability(False) *default to True
  - Assert That crew.IsAvailable == True

### GameManager

*Handles the simulation updates and stores the data for the scenario including a list of StormStates and Crews, time passed in the scenario, and the restoration status.*

*In code:* [GameManager.ts](../src/classes/GameManager.ts): `scenarioStart` [L32](../src/classes/GameManager.ts#L32), `scenarioUpdate` [L37](../src/classes/GameManager.ts#L37), `scenarioEnd` [L125](../src/classes/GameManager.ts#L125), `calcTotalPercent` [L130](../src/classes/GameManager.ts#L130); tests in [GameManager.test.ts](../src/tests/GameManager.test.ts). *(`loadScenarioFromDataBase` and `currentScenario` are not implemented; `calcTotalPercent` returns 0–100 weighted by population.)*

**Attributes**
- Double timePassed
- Double totalPercentRestored
- currentScenario(Scenario)
- crewList list(Crew)
- stormStates list(Storm)
- totalBudgetUsed(int) *(TestCases.docx only)*

**Functions**
- `loadScenarioFromDataBase(string)`
  - Instantiates the GameManager object with data retrieved from the database in the form of a string.
- `scenarioStart()`
  - Starts recording the timePassed and calls scenarioUpdate at a set interval
- `scenarioUpdate()`
  - Move Crews, updating the restoration percent, and calculating accrued costs
- `scenarioEnd()`
  - Stops the recording of timePassed and saves the total cost of each Crew that was active
- `calcTotalPercent(stormStates)`
  - Average all of the values returned by calcOutages of each Storm in the stormStates list

**Test Cases**
- **Test loadScenarioFromDatabase**
  - Ensure the scenario is loaded
  - Gracefully return if scenario is not found
- **Test calcTotalPercent**
  - Input storm state percentages 0.1, 0.3, 0.5
  - Assert function returns 0.3
- **Test scenarioStart**
  - Assert that totalBudgetUsed = 0
  - Assert that Scenario.totalpercentrestored = 0
- **Test scenarioUpdate**
  - Input 3 crewlist[].cost = 1000
  - Input crewlist[0].isavailable = true
  - Input crewlist[1].isavailable = false
  - Input crewlist[2].isavailable = false
  - Input 3 stormStates[].popAreaAffected = 1000
  - Input totalPercentRestored = 0
  - Assert that all in scenario.stormstates[].calcOutages = 3000
  - Assert that totalBudgetUsed = 2000
- **Test scenarioEnd**
  - Input 3 crewlist[].cost = 1000
  - Input crewlist[0].isavailable = true
  - Input crewlist[1].isavailable = false
  - Input crewlist[2].isavailable = false
  - Assert that totalBudgetUsed = 2000
  - Assert that all in scenario.stormstates[].calcOutages = 0
  - Assert that Scenario.totalpercentrestored = 1

### Scenario

*A helper class that interfaces with the database data which contains leaderboard entries and the initial state of the storm and crews for the scenario.*

*In code:* [Scenario.ts](../src/classes/Scenario.ts): `setInitialState` [L38](../src/classes/Scenario.ts#L38), `getStorms` (for `getStormUsed`) [L50](../src/classes/Scenario.ts#L50), `getInitialCrews` [L54](../src/classes/Scenario.ts#L54); integration test in [ScenarioDatabase.test.ts](../src/tests/ScenarioDatabase.test.ts). *(`leaderboardRecords` and `addLeaderboardRecord` are not implemented; `addStorm` at [L42-44](../src/classes/Scenario.ts#L42-L44) does nothing because `initialStorms` starts as `null`.)*

**Attributes**
- leaderboardRecords : LeaderboardEntry[]
- stormUsed : Storm
- initialCrews : Crew[]
- Initial State : state

**Functions**
- `addLeaderboardRecord(record: LeaderboardEntry)`
  - Adds a new record to the list of entries in the leaderboard list, also updates the database
- `setInitialState(state)`
  - Sets the initial state attribute
- `getStormUsed(): Storm`
  - Returns the storm stored in the class object
- `GetInitialCrews(): Crew[]`
  - Returns the list of crews for the initial state

**Test Cases**
- **Test addEmptyLeaderboardRecord**
  - Initialize empty leaderboard
  - Assert that leaderboard has 1 entry after addLeaderboardRecord(newrecord)
- **Test addLeaderboardRecord**
  - Set Record variable to `{"name": "User", "TotalCost": 5000.0}`
  - Call Scenario.addLeaderboardRecord(Record)
  - Assert that length of Scenario.leaderBoardRecords == 1 (assuming initially empty)
  - Assert that Scenario.leaderboardRecords[0] == Record
- **Test setInitialState**
  - Set State variable to `{"Time Passed": 0.0, "TotalPercentRestored": 0.0}`
  - Call scenario.setInitialState(state)
  - Assert that Scenario.InitialState == State
- **Test GetInitialCrews**
  - Crew data will be stored in data base
  - Retrieve Crew data, I.E Crew1.efficiency = 5, Crew1.cost = 20.0
  - Append Crews list with Crew1
  - Call Scenario.getInitialCrews(Crews)
  - Assert that length of InitialCrews == 1
  - Assert that InitialCrews[0] == Crew1
  - Assert that InitialCrews[0].efficiency == 5
  - Assert that InitialCrews[0].cost == 20.0

### Storm

*An area on the map that shows the number of people affected by a storm. This will be a circle area on the map that requires a Crew to decrease damage and affected population.*

*In code:* [Storm.ts](../src/classes/Storm.ts): `calcOutages` [L23](../src/classes/Storm.ts#L23); tests in [Storm.test.ts](../src/tests/Storm.test.ts). *(`calcOutages` takes no argument, returns a count of people, and is not called by the game.)*

**Attributes**
- Size : float
- Damage : float
- Population of area affected : int

**Functions**
- `CalcOutages(Population) : int`
  - Returns a percentage of people affected by outages *(Final Report)*; returns the amount of people affected by outages *(TestCases.docx)*

**Test Cases**
- **Test calcOutages**
  - Input popAreaAffected 100
  - Input damagePercent 0.5
  - Assert function returns 50

---

## Traceability Notes

These mismatches between the source documents are recorded as they appear and have not been fixed here:

- **Single scenario:** The source documents still describe multiple selectable scenarios, each with its own leaderboard. This file has been revised to the single-scenario scope (see [Scope Decision](#scope-decision-single-scenario)); the source documents have not.
- **Architecture:** The source documents still describe a Flask backend and a two-container Docker setup. This file has been revised to Vite server actions and the five-service Docker Compose setup (see [Architecture Decision](#architecture-decision-vite-server-actions-react-and-docker-compose)); the source documents have not.
- **FR-3 labels:** The traceability spreadsheet labels FR-3A "Crew Cost tracking" and FR-3B "Crew cost Calculation". The Final Report defines FR-3B as tracking the storm's size and position, and FR-3C as the cost calculation.
- **Untraced requirements:** FR-1E and FR-3C have no row in the traceability matrix.
- **New requirements:** FR-5 and FR-6 are not in the source documents or the traceability spreadsheet. Their traced use cases were assigned in this file.
- **GameManager:** TestCases.docx adds a `totalBudgetUsed` attribute that is not in the Final Report's class design.
- **Storm.CalcOutages:** The Final Report says it returns a percentage. TestCases.docx says it returns an amount of people, which matches its test (100 × 0.5 = 50).
- **TestChangeAvailability:** The test calls `changeAvailability(False)` but asserts that `IsAvailable == True`.

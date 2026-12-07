# Outage Simulator: Requirements

This document combines the requirements from three source documents in this folder:

- **Final Report CS 4900.docx**: functional and non-functional requirements, restraints, and class design
- **TestCases.docx**: class-level requirements and unit test cases
- **Traceability tables Final.xlsx**: requirement → use case → design method traceability

Requirement text is copied word for word from the sources, except where noted under [Scope Decision: Single Scenario](#scope-decision-single-scenario).

---

## Scope Decision: Single Scenario

The project has been scoped down to **one storm scenario** instead of multiple selectable scenarios. As a result:

- There is no scenario selection step; the simulation always loads the one scenario.
- There is one leaderboard, belonging to that scenario, instead of one leaderboard per scenario.
- The scenario database holds the single static scenario.

The affected requirements (FR-1A, FR-1B, FR-1C, FR-2A, FR-2B, FR-2E) and use cases (UC1, UC7, UC8) have been revised below. Each revised requirement keeps its original wording in an *Originally* note.

---

## Functional Requirements

### FR-1 Features

- **FR-1A:** The system shall allow users to run the simulator that explores a predefined storm scenario with outages across locations in Michigan.
  - *Originally:* The system shall allow users to run the simulator that explores predefined storm scenarios with outages across locations in Michigan.
  - *Traced use cases:* UC1, UC2, UC3, UC4, UC5, UC6
- **FR-1B:** The system shall have a single storm scenario based on past storms in history.
  - *Originally:* The system shall have different selectable storm scenarios based on past storms in history, similar to a difficulty level in a game.
  - *Traced use cases:* UC1
- **FR-1C:** The scenario shall have a leaderboard for lowest cost in terms of money spent and fastest complete restoration in a unit of minutes.
  - *Originally:* Each scenario shall have its own leaderboard for lowest cost in terms of money spent and fastest complete restoration in a unit of minutes.
  - *Traced use cases:* UC6, UC7, UC8
- **FR-1D:** During simulation, Users shall keep track of a budget and allocated resources, attempting to minimize costs and time for a complete storm restoration.
  - *Traced use cases:* UC3, UC4, UC5
- **FR-1E:** During Simulation, Users shall assign outage teams to locations to restore storms.
  - *Traced use cases:* Not traced

### FR-2 Data Handling

- **FR-2A:** The system shall maintain a single leaderboard for the storm scenario.
  - *Originally:* The system shall maintain a separate leaderboard for each storm scenario.
  - *Traced use cases:* UC7, UC8
- **FR-2B:** Each leaderboard entry shall contain total resources used and total restoration time for the scenario along with a corresponding name.
  - *Originally:* Each leaderboard entry shall contain total resources used and total restoration time for each scenario along with a corresponding name.
  - *Traced use cases:* UC6, UC7
- **FR-2C:** Upon the end of the simulation, the server shall ask the user for their name, to be recorded and used for a leaderboard entry.
  - *Traced use cases:* UC6, UC7
- **FR-2D:** Two leaderboards shall be displayed to all users at the beginning of the simulation that ranks users based total resources and total restoration time.
  - *Traced use cases:* UC2, UC8
- **FR-2E:** The system shall maintain a database containing the static storm scenario.
  - *Originally:* The system shall maintain a database of static storm scenarios.
  - *Traced use cases:* UC1, UC3, UC8

### FR-3 Calculations

- **FR-3A:** The system shall keep track of the cost to deploy and position of each crew.
  - *Traced use cases:* UC3, UC4, UC5
- **FR-3B:** The system shall keep track of the size and position of a storm.
  - *Traced use cases:* UC3, UC4, UC5 (see [Traceability Notes](#traceability-notes))
- **FR-3C:** The system shall perform calculations based on FR-3A and FR-3B to add to the budget tracked by a given simulation instance.
  - *Traced use cases:* Not traced

### FR-4 Learnability

- **FR-4A:** The system shall display a pop-up page before the simulation starts explaining how to use the simulation, such as how to send a crew to a storm site.
  - *Traced use cases:* UC2

---

## Non-Functional Requirements

### NF-1 Platform

- **NF-1A:** The frontend application shall be implemented using React and the Leaflet Javascript Library, with a backend using the python library "Flask".
- **NF-1B:** The application shall serve a user interface to Chromium based browsers.
- **NF-1C:** The program shall be hosted on a machine running Docker with a container for serving the app and a MariaDB container for the database.

### NF-2 Performance

- The program shall support a minimum of 100 concurrent users with a response time of less than 2 seconds for 99% of requests.

### NF-3 Usability

- Those familiar with map applications shall be able to understand the user interface within 10 seconds of using it.

### NF-4 Security

- The page served to users shall use the HTTPS protocol and have an SSL certificate provided by Cloudflare.

### NF-5 Scalability

- The program shall support the expansion into map areas other than Michigan.

---

## Restraints

### R-1 Hardware Requirements

- The backend server shall require a minimum of 2GB RAM and 2 CPU cores.

### R-2 Data

- The data used to make the simulation shall be entirely fictional and only represent a theoretical scenario as to not require the use of any sensitive customer information.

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
- **FR-3 labels:** The traceability spreadsheet labels FR-3A "Crew Cost tracking" and FR-3B "Crew cost Calculation". The Final Report defines FR-3B as tracking the storm's size and position, and FR-3C as the cost calculation.
- **Untraced requirements:** FR-1E and FR-3C have no row in the traceability matrix.
- **GameManager:** TestCases.docx adds a `totalBudgetUsed` attribute that is not in the Final Report's class design.
- **Storm.CalcOutages:** The Final Report says it returns a percentage. TestCases.docx says it returns an amount of people, which matches its test (100 × 0.5 = 50).
- **TestChangeAvailability:** The test calls `changeAvailability(False)` but asserts that `IsAvailable == True`.

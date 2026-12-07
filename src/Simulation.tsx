import { useEffect, useRef, useState } from "react";
import { Circle, MapContainer, Polyline, Popup, TileLayer } from "react-leaflet";
import { SideBar } from "./components/SideBar.tsx";
import { CrewEntry } from "./components/CrewEntry.tsx";
import { ScoreBox } from "./components/ScoreBox.tsx";
import { StormEntry } from "./components/StormEntry.tsx";
import type { LatLngExpression } from "leaflet";
import { MapFocus } from "./components/MapFocus.tsx";
import ReactLeafletDriftMarker from "react-leaflet-drift-marker";
import Gamemanager from "./classes/GameManager"
import Storm from "./classes/Storm"
import type Scenario from "./classes/Scenario.ts";
import { BasicCrewAssignmentPolicy } from "./simulation/BasicCrewAssignment";
import { CrewReassignmentPolicy } from "./simulation/CrewReassignment.ts";
import { SimulationScoring } from "./simulation/SimulationScoring.ts";
import { loadLeaderboardEntriesFromDB, submitLeaderboardScore } from "./lib/DatabaseUtil.server.ts";
import { fetchRoute } from "./lib/routing.server.ts";
import { positionAlong, travelMsFor, type LatLngTuple } from "./lib/routing.ts";
import { stringDoubleValueSourceType } from "ts-sql-query/utils/symbols";

// How often traveling crew markers advance along their routes
const ROUTE_ANIMATION_TICK_MS = 200;

interface RouteAnimation {
  path: LatLngTuple[];
  startedAt: number;
  durationMs: number;
}

export default function Simulation(args: {selectedScenario: Scenario}) {
  const mapRef = useRef(null);
  const [mapFocus, setMapFocus] = useState<LatLngExpression>([
    44.308127, -84.704229,
  ]);

  //const selectedScenario = 
    //scenarios.find((scenario) => scenario.name == "Test Scenario 1") ??
    //scenarios[0];
  
  //variable states are now owned by react and can be updated per frame locally
  const [storms, setStorms] = useState(() =>
    args.selectedScenario.initialStorms.map((storm) =>
      Object.assign(
        Object.create(Storm.prototype) as Storm,
        storm,
        {
          initialPopulationAffected: storm.populationAffected,
          percentRestored: storm.populationAffected > 0 ? 0 : 1
        }
      )
    )
  );
  const [crews, setCrews] = useState(args.selectedScenario.initialCrews ?? []);
  const [workingCrewNames, setWorkingCrewNames] = useState<string[]>([]);
  const arrivalTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  // Road routes currently being driven, drawn as polylines
  const [crewRoutes, setCrewRoutes] = useState<Record<string, LatLngTuple[]>>({});
  // On-screen marker positions for traveling crews (crew.location is the destination)
  const [displayPositions, setDisplayPositions] = useState<Record<string, LatLngTuple>>({});
  const displayPosRef = useRef<Record<string, LatLngTuple>>({});
  const routeAnimations = useRef<Map<string, RouteAnimation>>(new Map());
  // Latest route request per crew; responses for older requests are ignored
  const routeRequestIds = useRef<Map<string, number>>(new Map());
  const gameOverRef = useRef(false);
  const [selectedCrewName, setSelectedCrewName] = useState<string | null>(null);
  const crewEntryRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const stormEntryRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [assignmentMessage, setAssignmentMessage] = useState<string | null>(null);
  const [outageNotification, setOutageNotification] = useState<string | null>(null);
  const [timePassed, setTimePassed] = useState(0);
  const [timerStarted, setTimerStarted] = useState(false)
  const [gameManager] = useState(() => new Gamemanager());
  const [totalBudgetUsed, setTotalBudgetUsed] = useState(0);
  const [totalCustomersRestored, setTotalCustomersRestored] = useState(0);
  const gameOver = timePassed >= gameManager.simulationDuration;


  useEffect(() => {
    gameOverRef.current = gameOver;
  }, [gameOver]);

  const [leaderboardStatus, setLeaderboardStatus] = useState<
    "idle" | "checking" | "qualified" | "not-qualified" | "submitting" | "submitted" | "error" >("idle");

  const [playerName, setPlayerName] = useState("");
  const [leaderboardError, setLeaderboardError] = useState("");
  const assignmentPolicy = new BasicCrewAssignmentPolicy();
  const reassignmentPolicy = new CrewReassignmentPolicy();

  //keep track of players current score
  const currentScore = SimulationScoring.calculateScore(
    totalCustomersRestored, totalBudgetUsed
  )

  const completedStorms = storms.filter(
    (storm) => storm.populationAffected <= 0).length;
  


  const timeRemaining = Math.max(
    0,
    gameManager.simulationDuration - timePassed
  )

  const minutes = Math.floor(timeRemaining / 60)
  const seconds = timeRemaining % 60;

  const formattedTime = 
      `${String(minutes).padStart(2, "0")}:` +
      `${String(seconds).padStart(2, "0")}`;

  function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
    if (!(key in record)) {
      return record;
    }

    const copy = { ...record };
    delete copy[key];
    return copy;
  }

  function setDisplayPosition(crewName: string, position: LatLngTuple) {
    displayPosRef.current = { ...displayPosRef.current, [crewName]: position };
    setDisplayPositions(displayPosRef.current);
  }

  // Drop a crew's route line and animated position; the marker falls back to crew.location
  function clearCrewRoute(crewName: string) {
    routeAnimations.current.delete(crewName);
    displayPosRef.current = withoutKey(displayPosRef.current, crewName);
    setDisplayPositions(displayPosRef.current);
    setCrewRoutes((previous) => withoutKey(previous, crewName));
  }

  function assignCrewToStorm(crewName: string, stormName: string) {

    if (gameOver) {
      return;
    }

    const selectedStorm = storms.find(
      (storm) => storm.name === stormName
    );

    const selectedCrew = crews.find(
      (crew) => crew.name === crewName
    );

    // Make sure the crew and storm exist
    if (!selectedStorm || !selectedCrew) {
      return;
    }

    // Don't assign crews to completed storms
    if (selectedStorm.populationAffected <= 0) {
      return;
    }

    // Don't reassign a crew to the storm it's already working on
    if (selectedCrew.assignedStormName === stormName) {
      return;
    }

    // Determine whether this is an initial assignment or reassignment
    const isReassignment = selectedCrew.assignedStormName !== null;

    // Choose the appropriate assignment policy
    const policy = isReassignment
      ? reassignmentPolicy
      : assignmentPolicy;

    // Cancel an existing arrival timer if the crew is traveling
    const previousTimer = arrivalTimers.current.get(crewName);

    if (previousTimer !== undefined) {
      clearTimeout(previousTimer);
      arrivalTimers.current.delete(crewName);
    }

    // Immediately stop the crew from working on its previous storm
    setWorkingCrewNames((previous) =>
      previous.filter((name) => name !== crewName)
    );

    // FR-5E: The route starts wherever the marker currently appears (mid-route on a reassignment)
    const start: LatLngTuple =
      displayPosRef.current[crewName] ??
      [selectedCrew.location.x, selectedCrew.location.y];

    // Assign or reassign using the appropriate policy
    const updatedCrews = policy.assignCrew(crews, crewName, selectedStorm);
    const movedCrew = updatedCrews.find((crew) => crew.name === crewName);

    if (!movedCrew || movedCrew.assignedStormName !== stormName) {
      return;
    }

    setCrews(updatedCrews);

    const destination: LatLngTuple = [movedCrew.location.x, movedCrew.location.y];

    // Start the simulation on the first assignment
    if (!timerStarted) {
      gameManager.scenarioStart();
      setTimerStarted(true);
    }

    // FR-5E: Stop any previous route and hold the marker in place while routing
    routeAnimations.current.delete(crewName);
    setCrewRoutes((previous) => withoutKey(previous, crewName));
    setDisplayPosition(crewName, start);

    const requestId = (routeRequestIds.current.get(crewName) ?? 0) + 1;
    routeRequestIds.current.set(crewName, requestId);

    // FR-5A: request a road route to the storm site from the server
    void fetchRoute(start, destination).then(({ path, durationSec }) => {
      // FR-5E: Ignore responses for superseded assignments or after the game ends
      if (routeRequestIds.current.get(crewName) !== requestId || gameOverRef.current) {
        return;
      }

      const durationMs = travelMsFor(durationSec);

      routeAnimations.current.set(crewName, {
        path,
        startedAt: performance.now(),
        durationMs,
      });
      setCrewRoutes((previous) => ({ ...previous, [crewName]: path }));

      // FR-5D: Start working once the crew reaches the storm
      const timer = setTimeout(() => {
        setWorkingCrewNames((previous) =>
          previous.includes(crewName)
            ? previous
            : [...previous, crewName]
        );

        arrivalTimers.current.delete(crewName);
        clearCrewRoute(crewName);
      }, durationMs);

      arrivalTimers.current.set(crewName, timer);
    });

    // Update the interface
    setAssignmentMessage(
      isReassignment
        ? `${crewName} reassigned to ${stormName}`
        : `${crewName} assigned to ${stormName}`
    );

    setSelectedCrewName(null);
  }


  useEffect(() => {
    if (!timerStarted || gameOver) {
      return;
    }

    const interval = setInterval(() => {
      // Synchronize the GameManager with current React state
      gameManager.crewList = crews;
      gameManager.stormStates = storms;

      // Run one simulation tick
      gameManager.scenarioUpdate(workingCrewNames);

      const previousStormNames = new Set(
        storms.map((storm) => storm.name)
      );

      const newOutages = gameManager.stormStates.filter(
        (storm) =>
          storm.isPopupOutage &&
          !previousStormNames.has(storm.name)
      );

      // FR-6D: create notification for popup storms
      if (newOutages.length > 0){
        const names = newOutages.map((outage) => outage.name);

        setOutageNotification(
          newOutages.length === 1
            ? `Additional outage discovered: ${names[0]}`
            : `${newOutages.length} additonal outages discovered: ${names.join(", ")}`
        );
      }


      // Update React state to redraw the interface
      setStorms(gameManager.stormStates);
      setTimePassed(gameManager.timePassed);
      setTotalBudgetUsed(gameManager.totalBudgetUsed);
      setTotalCustomersRestored(gameManager.totalCustomersRestored);

    }, 1000);

    return () => clearInterval(interval);

  }, [
    timerStarted,
    gameOver,
    storms,
    crews,
    workingCrewNames,
    gameManager,
  ]);

  // FR-5C: Advance traveling crew markers along their road routes
  useEffect(() => {
    const interval = setInterval(() => {
      const animations = routeAnimations.current;

      if (animations.size === 0) {
        return;
      }

      const now = performance.now();
      const next = { ...displayPosRef.current };

      animations.forEach((animation, crewName) => {
        const fraction = (now - animation.startedAt) / animation.durationMs;
        next[crewName] = positionAlong(animation.path, fraction);
      });

      displayPosRef.current = next;
      setDisplayPositions(next);
    }, ROUTE_ANIMATION_TICK_MS);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timers = arrivalTimers.current;
    const animations = routeAnimations.current;
    const requestIds = routeRequestIds.current;

    return () => {
      timers.forEach((timer) => {
        clearTimeout(timer);
      });

      timers.clear();
      animations.clear();
      requestIds.clear();
    };
  }, []);

  //cancel crew arrivals and freeze travel on simulation end
  useEffect(() => {
    if (!gameOver) {
      return;
    }

    arrivalTimers.current.forEach((timer) => {
      clearTimeout(timer);
    });

    arrivalTimers.current.clear();
    routeAnimations.current.clear();
    routeRequestIds.current.clear();
  }, [gameOver]);


  // STEP 2C: Check leaderboard qualification when the game finishes
  useEffect(() => {
    if (!gameOver) {
      return;
    }

    let cancelled = false;

    async function checkLeaderboard() {
      setLeaderboardStatus("checking");

      try {
        const entries = await loadLeaderboardEntriesFromDB(
          args.selectedScenario.leaderboardId
        );

        if (cancelled) {
          return;
        }

        const sorted = [...entries].sort(
          (a, b) => b.score - a.score
        );

        const qualifies =
          sorted.length < 5 ||
          currentScore > sorted[4].score;

        setLeaderboardStatus(
          qualifies ? "qualified" : "not-qualified"
        );

      } catch (error) {
        if (cancelled) {
          return;
        }

        console.error("Leaderboard check failed:", error);
        setLeaderboardError(
          "Could not check leaderboard eligibility."
        );
        setLeaderboardStatus("error");
      }
    }

    void checkLeaderboard();

    return () => {
      cancelled = true;
    };
  }, [gameOver, currentScore, args.selectedScenario.leaderboardId]);


  // Submit a qualifying score to the leaderboard
  async function handleLeaderboardSubmit() {
    const name = playerName.trim();

    // Only allow valid submissions from qualifying players
    if (
      !gameOver ||
      leaderboardStatus !== "qualified" ||
      name.length === 0 ||
      name.length > 40
    ) {
      return;
    }

    setLeaderboardStatus("submitting");
    setLeaderboardError("");

    try {
      const saved = await submitLeaderboardScore(
        args.selectedScenario.leaderboardId,
        name,
        currentScore
      );

      if (saved) {
        // Score was successfully added to the top five
        setLeaderboardStatus("submitted");
      } else {
        // The score no longer qualifies
        setLeaderboardStatus("not-qualified");
      }

    } catch (error) {
      console.error("Leaderboard submission failed:", error);

      setLeaderboardError(
        "Could not submit your score. Please try again."
      );

      setLeaderboardStatus("qualified");
    }
  }



  if (!args.selectedScenario) {
    return <div>No scenario data loaded.</div>;
  }

  return (
    
    <div className="flex relative">
      <SideBar title="Storms">
        {/* FR-6D: hide restored popup outages from the sidebar */}
        {storms.filter(storm => !storm.isPopupOutage || storm.populationAffected > 0)
          .slice().reverse().map((storm) => {
          const workingCrews = crews.filter(
            (crew) =>
              crew.assignedStormName === storm.name &&
              workingCrewNames.includes(crew.name)
          );

          const totalEfficiency = workingCrews.reduce(
            (sum, crew) => sum + crew.efficiency,
            0
          );

          return (
            <div 
              key={storm.name}
              ref = {(element) => {
                if (element) {
                  stormEntryRefs.current.set(storm.name, element);
                } else {
                  stormEntryRefs.current.delete(storm.name)
                }
              }}
            
            >
              <StormEntry
                storm={storm}
                entryClicked={setMapFocus}
              />

              {/* FR-6D: label popup outages in the sidebar */}
              {storm.isPopupOutage && (
                <div 
                  style = {{
                    padding: "4px 8px",
                    color: "#b45309",
                    fontWeight: "bold",
                    fontSize: "12px"
                  }}
                >
                  Additional Outage 
                </div>
              )}

              <div style={{ padding: "8px" }}>
                <div>
                  Restored: {(storm.percentRestored * 100).toFixed(1)}%
                </div>

                <progress
                  value={storm.percentRestored}
                  max={1}
                  style={{ width: "100%", height: "18px" }}
                />

                <div style={{ fontSize: "12px" }}>
                  Working crews: {workingCrews.length}
                </div>

                <div style={{ fontSize: "12px" }}>
                  Combined efficiency: {totalEfficiency}
                </div>

                {storm.percentRestored >= 1 && (
                  <div>Restoration Complete!</div>
                )}
              </div>
            </div>
          );
        })}
      </SideBar>
      <SideBar title="Crews" alignment="right">
        {crews.map((crew) => {
          const isSelected = selectedCrewName === crew.name;

          return (
            <div
              key={crew.name}
              ref={(element) => {
                if(element) {
                  crewEntryRefs.current.set(crew.name, element);
                } else {
                  crewEntryRefs.current.delete(crew.name)
                }
              }}
              style={{
                marginBottom: "12px",
                padding: "8px",
                border: isSelected ? "2px solid black" : "1px solid #ccc",
                borderRadius: "8px",
                backgroundColor: isSelected ? "#f3f4f6" : "white",
              }}
            >
              <div
                onClick={() => {
                    setSelectedCrewName(isSelected ? null : crew.name);
                    setAssignmentMessage(null);
                  
                }}
                style={{
                  cursor: "pointer",
                }}
              >
                <CrewEntry crew={crew} entryClicked={setMapFocus} />
              </div>

              {!crew.isAvailable && (
                <div style={{ marginTop: "6px", fontSize: "14px" }}>
                  Assigned to: {crew.assignedStormName}
                </div>
              )}

              {isSelected && (
                <div style={{ marginTop: "8px" }}>
                  <label>
                    {crew.assignedStormName
                    ? "Reassign to storm:"
                    : "Assign to storm:"}
                    <select
                      defaultValue=""
                      onChange={(event) => {
                        const stormName = event.target.value;

                        if (stormName !== "") {
                          assignCrewToStorm(crew.name, stormName);
                        }
                      }}
                      style={{
                        display: "block",
                        width: "100%",
                        marginTop: "4px",
                        padding: "4px",
                      }}
                    >
                      <option value="" disabled>
                        Select storm
                      </option>

                      {/* FR-6D: list popup outages in their own group */}
                      {[
                        { label: "Main Storms", isPopup: false },
                        { label: "Popup Outages", isPopup: true }
                      ].map((group) => (
                        <optgroup key={group.label} label={group.label}>
                          {storms
                            .filter(
                              (storm) =>
                                Boolean(storm.isPopupOutage) === group.isPopup &&
                                storm.populationAffected > 0 &&
                                storm.name !== crew.assignedStormName
                            )
                            .sort((a, b) => a.name.localeCompare(b.name))
                            .map((storm) => (
                              <option key={storm.name} value={storm.name}>
                                {storm.name}
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </div>
          );
        })}
      </SideBar>
      <ScoreBox score={currentScore} />
      
      <div
        style={{
          position: "fixed",
          bottom: "20px",
          right: "20px",
          zIndex: 1000,
          backgroundColor: "white",
          color: "black",
          padding: "14px 20px",
          border: "1px solid #ccc",
          borderRadius: "8px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
          textAlign: "center",
          minWidth: "200px",
        }}
      >
        {/* Customers restored */}
        <div
          style={{
            fontSize: "14px",
            fontWeight: "bold",
            marginBottom: "4px",
          }}
        >
          Total Outages Restored
        </div>

        <div
          style={{
            fontSize: "24px",
            fontWeight: "bold",
            color: "#16a34a",
          }}
        >
          {totalCustomersRestored.toLocaleString("en-US")}
        </div>

        <div
          style={{
            height: "1px",
            backgroundColor: "#ddd",
            margin: "12px 0",
          }}
        />

        {/* Operating cost */}
        <div
          style={{
            fontSize: "13px",
            fontWeight: "bold",
            marginBottom: "4px",
          }}
        >
          Total Operating Cost
        </div>

        <div
          style={{
            fontSize: "20px",
            fontWeight: "bold",
            color: "#dc2626",
          }}
        >
          ${totalBudgetUsed.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </div>
      </div>



      <div style= {{
        position: "fixed",
        top: "20px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 999999,
        backgroundColor: "white",
        color: "black",
        padding: "12px",
        border: "1px solid black",
        borderRadius: "8px",
      }}
      >
        <div>{selectedCrewName === null
        ? "Select a crew from the sidebar"
        : `Selected crew: ${selectedCrewName}`}
        </div>

        {assignmentMessage !== null && (
          <div> {assignmentMessage}</div>
        )}

        {/* FR-6D: alert the player to new popup outages */}
        {outageNotification !== null && (
          <div 
            role = "alert"
            style = {{
              marginTop: "10px",
              padding: "10px",
              backgroundColor: "#ffedd5",
              color: "#9a3412",
              border: "1px solid #fb923c",
              borderRadius: "6px",
              maxWidth: "380px"
            }}
          >
            <strong>New outage discovered</strong>

            <div style={{ marginTop: "4px"}}>
              {outageNotification}
            </div>

            <button 
              type="button"
              onClick={() => setOutageNotification(null)}
              style = {{
                marginTop: "8px",
                padding: "4px 8px",
                cursor: "pointer"
              }}
            >
              Dismiss
            </button>
          </div>
        )}

        <div style={{
          marginTop: "8px",
          fontWeight: "bold",
          fontSize: "18px"
        }}>
          Time Remaining: {formattedTime}
        </div>

        {gameOver && (
          <div
            style = {{
              marginTop: "10px",
              color: "#dc2626",
              fontWeight: "bold"
            }}
          >
            Simulation Complete!
          </div>
        )}
      </div>

      <div id="main" className="absolute z-0">
        <MapContainer
          center={mapFocus}
          zoom={8}
          ref={mapRef}
          style={{ height: "100vh", width: "100vw" }}
        >
          <MapFocus pos={mapFocus} />
          {/* FR-5C: draw each traveling crew's road route */}
          {!gameOver && Object.entries(crewRoutes).map(([crewName, path]) => (
            <Polyline
              key={`route-${crewName}`}
              positions={path}
              pathOptions={{
                color: "#2563eb",
                weight: 4,
                opacity: 0.7,
                dashArray: "6 6",
              }}
            />
          ))}
          {crews.map((crew) => {
            return (
              <ReactLeafletDriftMarker
                key={crew.name}
                position={
                  displayPositions[crew.name] ?? [crew.location.x, crew.location.y]
                }
                duration={ROUTE_ANIMATION_TICK_MS}
                eventHandlers= {{
                  click: () => {
                  
                      setSelectedCrewName(crew.name);
                      setAssignmentMessage(null);

                      crewEntryRefs.current.get(crew.name)?.scrollIntoView({
                        behavior: "smooth",
                        block: "nearest"
                      });
                    
                  }
                }}
              >
                <Popup>
                  <div>
                    <strong>{crew.name}</strong>
                    <br />
                    Cost: ${crew.cost}
                    <br />
                    Efficiency: {crew.efficiency}
                    <br />
                    Status:{" "}
                    {crew.assignedStormName === null
                      ? "Available"
                      : workingCrewNames.includes(crew.name)
                        ? "Working"
                        : "Traveling"}
                    <br />
                    Assigned Storm: {crew.assignedStormName ?? "None"}
                  </div>
                </Popup>
              </ReactLeafletDriftMarker>
            );
          })}
          {storms.map((storm) => {
            const restored = Math.max(0, Math.min(1, storm.percentRestored));

            const red = Math.round(255 * (1 - restored));
            const green = Math.round(255 * restored);

            // FR-6D: popup outages are drawn as dashed amber circles
            const stormColor = 
            storm.isPopupOutage && restored < 1
            ? "#f59e0b"
            : `rgb(${red}, ${green}, 0)`;

            return (
              <Circle
                key={storm.name}
                center={[storm.center.x, storm.center.y]}
                eventHandlers={{ 
                  click: () => {
                    
                    stormEntryRefs.current.get(storm.name)?.scrollIntoView({
                      behavior: "smooth",
                      block: "nearest"
                    });
                  }
                }}
                pathOptions={{
                  color: stormColor,
                  fillColor: stormColor,
                  fillOpacity: 0.25,
                  dashArray: storm.isPopupOutage ? "8 5": undefined,
                }}
                radius={storm.size}
              >
                <Popup>
                  <div>
                    <strong>{storm.name}</strong>
                    <br />
                    Restored: {(storm.percentRestored * 100).toFixed(1)}%
                    <br />
                    Population affected: {storm.populationAffected}
                  </div>
                </Popup>
              </Circle>
            );
          })}
          <TileLayer
              attribution="Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ, USGS, Intermap, iPC, NRCAN, Esri Japan, METI, Esri China, TomTom"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
            //attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            //url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
        </MapContainer>
      </div>

      {/* End-of-game report */}
      {gameOver && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000000,
          }}
        >
          <div
            style={{
              backgroundColor: "white",
              color: "black",
              padding: "30px",
              borderRadius: "12px",
              width: "360px",
              maxWidth: "90vw",
              textAlign: "center",
              boxShadow: "0 4px 20px rgba(0, 0, 0, 0.25)",
            }}
          >
            <h2
              style={{
                fontSize: "24px",
                fontWeight: "bold",
                marginBottom: "8px",
              }}
            >
              Simulation Complete!
            </h2>

            <p style={{ marginBottom: "24px", color: "#666" }}>
              Final Storm Restoration Report
            </p>

            <div style={{ marginBottom: "16px" }}>
              <div style={{ fontSize: "14px", color: "#666" }}>
                Total Customers Restored
              </div>
              <div style={{ fontSize: "24px", fontWeight: "bold" }}>
                {totalCustomersRestored.toLocaleString("en-US")}
              </div>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <div style={{ fontSize: "14px", color: "#666" }}>
                Total Operating Cost
              </div>
              <div style={{ fontSize: "22px", fontWeight: "bold" }}>
                ${totalBudgetUsed.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
            </div>

            <div style={{ marginBottom: "20px" }}>
              <div style={{ fontSize: "14px", color: "#666" }}>
                Storms Fully Restored
              </div>
              <div style={{ fontSize: "24px", fontWeight: "bold" }}>
                {completedStorms}
              </div>
            </div>

            <div
              style={{
                borderTop: "1px solid #ddd",
                paddingTop: "20px",
              }}
            >
              <div style={{ fontSize: "16px", fontWeight: "bold" }}>
                Final Score
              </div>

              <div
                style={{
                  fontSize: "36px",
                  fontWeight: "bold",
                  color: "#16a34a",
                  marginTop: "6px",
                }}
              >
                {currentScore.toLocaleString("en-US")}
              </div>
              
              {/* Leaderboard qualification and submission */}
              <div style={{ marginTop: "20px" }}>

                {leaderboardStatus === "checking" && (
                  <p>Checking leaderboard...</p>
                )}

                {leaderboardStatus === "qualified" && (
                  <div>
                    <h3
                      style={{
                        fontSize: "18px",
                        fontWeight: "bold",
                        color: "#16a34a",
                        marginBottom: "10px",
                      }}
                    >
                      New Top 5 Score!
                    </h3>

                    <p style={{ marginBottom: "12px" }}>
                      Enter your name to join the leaderboard.
                    </p>

                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void handleLeaderboardSubmit();
                      }}
                    >
                      <input
                        type="text"
                        value={playerName}
                        onChange={(event) => setPlayerName(event.target.value)}
                        maxLength={40}
                        placeholder="Enter your name"
                        required
                        style={{
                          width: "100%",
                          boxSizing: "border-box",
                          padding: "10px",
                          border: "1px solid #ccc",
                          borderRadius: "6px",
                          marginBottom: "10px",
                        }}
                      />

                      <button
                        type="submit"
                        disabled={!playerName.trim()}
                        style={{
                          width: "100%",
                          padding: "10px",
                          backgroundColor: "#16a34a",
                          color: "white",
                          border: "none",
                          borderRadius: "6px",
                          fontWeight: "bold",
                          cursor: "pointer",
                        }}
                      >
                        Submit Score
                      </button>
                    </form>
                  </div>
                )}

                {leaderboardStatus === "submitting" && (
                  <p>Submitting your score...</p>
                )}

                {leaderboardStatus === "submitted" && (
                  <p style={{ color: "#16a34a", fontWeight: "bold" }}>
                    Score submitted successfully!
                  </p>
                )}

                {leaderboardStatus === "not-qualified" && (
                  <p style={{ color: "#666" }}>
                    You did not reach the top five this time.
                  </p>
                )}

                {leaderboardStatus === "error" && (
                  <p style={{ color: "#dc2626" }}>
                    {leaderboardError}
                  </p>
                )}

                {leaderboardError &&
                  leaderboardStatus === "qualified" && (
                    <p style={{ color: "#dc2626", marginTop: "8px" }}>
                      {leaderboardError}
                    </p>
                  )}
              </div>
              <button
                type="button"
                onClick={() => window.location.assign("/")}
                style={{
                  display: "block",
                  width: "100%",
                  marginTop: "24px",
                  padding: "12px",
                  backgroundColor: "#2563eb",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "16px",
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
              >
                Back to Main Menu
              </button>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
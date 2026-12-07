import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./App.css";
import { loadLeaderboardEntriesFromDB } from "./lib/DatabaseUtil.server.ts";
import { loadSelectedScenario } from "./lib/ScenarioRepo.server.ts";
import Leaderboard from "./Leaderboard.tsx";
import LeaderboardEntry from "./classes/LeaderboardEntry.ts";
import Simulation from "./Simulation.tsx";
import HowToPlay from "./Tutorial.tsx";
// Runs on startup, only once


// FR-1B: the server picks the scenario named by SCENARIO_NAME in .env
const selectedScenario = await loadSelectedScenario();
console.log("Selected scenario:", selectedScenario);

// Server actions return plain JSON, so rebuild the class instances on the client.
const leaderboardEntries = (await loadLeaderboardEntriesFromDB(selectedScenario.leaderboardId)).map(
  (entry) => new LeaderboardEntry(entry.name, entry.score)
);

console.log(
  "Loaded storms:",
  selectedScenario.initialStorms
);

console.log(
  "Loaded crews:",
  selectedScenario.initialCrews
);



// Component re-renders every state change
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Leaderboard entries={leaderboardEntries} />} />
        <Route path="/app" element={<Simulation selectedScenario={selectedScenario}/>} />
        <Route path="/tutorial" element={<HowToPlay/>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

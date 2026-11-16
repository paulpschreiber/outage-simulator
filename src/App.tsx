import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import "./App.css";
import { loadAllScenariosFromDB } from "./lib/DatabaseUtil.server.ts";
import Leaderboard from "./Leaderboard.tsx";
import Simulation from "./Simulation.tsx";

// Runs on startup, only once
const scenarios = await loadAllScenariosFromDB();

const selectedScenario = 
  scenarios.find((scenario) => scenario.name == "Full Class Test Scenario") ??
  scenarios[0];
console.log("All scenarios:", scenarios);
console.log("Selected scenario:", selectedScenario);

console.log(
  "Loaded storms:",
  selectedScenario?.initialStorms
);

console.log(
  "Loaded crews:",
  selectedScenario?.initialCrews
);



// Component re-renders every state change
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Leaderboard />} />
        <Route path="/app" element={<Simulation selectedScenario={selectedScenario}/>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

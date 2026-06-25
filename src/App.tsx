import { Circle, MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import "./App.css";
import { useRef, useState } from "react";
import { SideBar } from "./components/SideBar.tsx";
import { CrewEntry } from "./components/CrewEntry.tsx";
import { ScoreBox } from "./components/ScoreBox.tsx";
import { StormEntry } from "./components/StormEntry.tsx";
import type { LatLngExpression } from "leaflet";
import { MapFocus } from "./components/MapFocus.tsx";
import { loadAllScenariosFromDB } from "./lib/DatabaseUtil.server.ts";

// Runs on startup, only once
const scenarios = await loadAllScenariosFromDB();

// Component re-renders every state change
function App() {
  const mapRef = useRef(null);
  const [mapFocus, setMapFocus] = useState<LatLngExpression>([
    44.308127, -84.704229,
  ]);

  let storms = scenarios[0].initialStorms ?? [];
  let crews = scenarios[0].initialCrews ?? [];

  return (
    <>
      <div className="flex relative">
        <SideBar title="Storms">
          {storms.map((element) => {
            return (
              <StormEntry
                key={element.name}
                storm={element}
                entryClicked={setMapFocus}
              />
            );
          })}
        </SideBar>
        <SideBar title="Crews" alignment="right">
          {crews.map((element) => {
            return (
              <CrewEntry
                key={element.name}
                crew={element}
                entryClicked={setMapFocus}
              />
            );
          })}
        </SideBar>
        <ScoreBox score={10} />
        <div id="main" className="absolute z-0">
          <MapContainer
            center={mapFocus}
            zoom={8}
            ref={mapRef}
            style={{ height: "100vh", width: "100vw" }}
          >
            <MapFocus pos={mapFocus} />
            {crews.map((crew) => {
              return (
                <Marker
                  key={crew.name}
                  position={[crew.location.x, crew.location.y]}
                >
                  <Popup>{crew.name}</Popup>
                </Marker>
              );
            })}
            {storms.map((storm) => {
              return (
                <Circle
                  key={storm.name}
                  center={[storm.center.x, storm.center.y]}
                  pathOptions={{ color: "red" }}
                  radius={storm.size}
                >
                  <Popup>Outage</Popup>
                </Circle>
              );
            })}
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {/* Additional map layers or components can be added here */}
          </MapContainer>
        </div>
      </div>
    </>
  );
}

export default App;

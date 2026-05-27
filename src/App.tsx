import { Circle, MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import "./App.css";
import { useRef, useState } from "react";
import { SideBar } from "./components/SideBar.tsx";
import { CrewEntry } from "./components/CrewEntry.tsx";
import { ScoreBox } from "./components/ScoreBox.tsx";
import Crew from "./classes/Crew.ts";
import Storm from "./classes/Storm.ts";
import { StormEntry } from "./components/StormEntry.tsx";
import type { LatLngExpression } from "leaflet";
import Point from "./classes/Point.ts";
import { MapFocus } from "./components/MapFocus.tsx";

function App() {
  const mapRef = useRef(null);
  const [mapFocus, setMapFocus] = useState<LatLngExpression>([44.308127, -84.704229]);

  const crews = [
    new Crew("In-State Crew"),
    new Crew("Out-of-State Crew"),
    new Crew("Crew 3"),
    new Crew("Crew 4"),
    new Crew("Crew 5"),
    new Crew("Crew 6"),
    new Crew("Crew 7"),
    new Crew("Crew 8"),
    new Crew("Crew 9"),
    new Crew("Crew 10"),
    new Crew("Crew 11"),
    new Crew("Crew 12"),
    new Crew("Crew 13"),
    new Crew("Crew 14"),
    new Crew("Crew 15")
  ];

  crews[0].location = new Point(44, -84);
  crews[1].location = new Point(41, -85.1);

  const storms = [
    new Storm("Storm 1"),
    new Storm("Storm 2"),
    new Storm("Storm 3"),
    new Storm("Storm 4"),
    new Storm("Storm 5"),
    new Storm("Storm 6"),
    new Storm("Storm 7"),
    new Storm("Storm 8"),
    new Storm("Storm 9"),
    new Storm("Storm 10"),
    new Storm("Storm 11"),
    new Storm("Storm 12"),
    new Storm("Storm 13"),
    new Storm("Storm 14"),
    new Storm("Storm 15"),
  ];

  storms[0].center = new Point(43, -85);
  storms[0].size = 50000;

  return (
    <>
      <div className="flex relative">
        <SideBar title="Storms">
          {storms.map(element => {
            return <StormEntry key={element.name} storm={element} entryClicked={setMapFocus}/>;
          })}
        </SideBar>
        <SideBar title="Crews" alignment="right">
          {crews.map(element => {
            return <CrewEntry key={element.name} crew={element} entryClicked={setMapFocus}/>;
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
            <MapFocus pos={mapFocus}/>
            {crews.map(crew => {
              return <Marker key={crew.name} position={[crew.location.x, crew.location.y]}>
                <Popup>{crew.name}</Popup>
              </Marker>
            })}
            {storms.map(storm => {
              return <Circle
                key={storm.name}
                center={[storm.center.x, storm.center.y]}
                pathOptions={{ color: "red" }}
                radius={storm.size}
              >
                <Popup>Outage</Popup>
              </Circle>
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

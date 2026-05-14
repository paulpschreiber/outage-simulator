import { Circle, MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import "./App.css";
import { useRef } from "react";
import { SideBar } from "./components/SideBar.tsx";
import { CrewEntry } from "./components/CrewEntry.tsx";
import { ScoreBox } from "./components/ScoreBox.tsx";

function App() {
  const mapRef = useRef(null);
  const latitude = 44.308127;
  const longitude = -84.704229;

  return (
    <>
      <div className="flex relative">
        <SideBar title="Storms"></SideBar>
        <SideBar title="Crews" alignment="right">
          <CrewEntry crew={1}></CrewEntry>
          <CrewEntry crew={2}></CrewEntry>
          <CrewEntry crew={3}></CrewEntry>
        </SideBar>
        <ScoreBox score={10} />
        <div id="main" className="absolute z-0">
          <MapContainer
            center={[latitude, longitude]}
            zoom={8}
            ref={mapRef}
            style={{ height: "100vh", width: "100vw" }}
          >
            <Marker position={[44, -84]}>
              <Popup>Local Crew</Popup>
            </Marker>
            <Marker position={[41, -85.1]}>
              <Popup>Out-of-State Crew</Popup>
            </Marker>
            <Circle
              center={[43, -85]}
              pathOptions={{ color: "red" }}
              radius={50000}
            >
              <Popup>Outage</Popup>
            </Circle>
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

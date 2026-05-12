import { MapContainer, TileLayer } from "react-leaflet";
import "./App.css";
import { useRef } from "react";

function App() {
  const mapRef = useRef(null);
  const latitude = 44.308127;
  const longitude = -84.704229;

  return (
    <>
      <div id="main" className="flex">
        <div id="left" className="flex-1">
          <h2>Storms</h2>
        </div>
        <div id="main" className="flex-1">
          <MapContainer
            center={[latitude, longitude]}
            zoom={8}
            ref={mapRef}
            style={{ height: "100vh", width: "60vw" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {/* Additional map layers or components can be added here */}
          </MapContainer>
        </div>
        <div id="right">
          <h2>Crews</h2>
          <table>
            <tr>Crew 1</tr>
            <tr>Crew 2</tr>
            <tr>Crew 3</tr>
          </table>
          <h2 style={{ paddingTop: "20px" }}>Out-of-state Crews</h2>
          <table>
            <tr>Crew 1</tr>
            <tr>Crew 2</tr>
            <tr>Crew 3</tr>
          </table>
        </div>
      </div>
    </>
  );
}

export default App;

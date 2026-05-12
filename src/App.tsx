import { MapContainer, TileLayer } from "react-leaflet";
import "./App.css";
import { useRef } from "react";

function App() {
  const mapRef = useRef(null);
  const latitude = 42.714732;
  const longitude = -84.52841;

  return (
    <>
      <div id="center">
        <MapContainer
          center={[latitude, longitude]}
          zoom={13}
          ref={mapRef}
          style={{ height: "100vh", width: "100vw" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {/* Additional map layers or components can be added here */}
        </MapContainer>
      </div>
    </>
  );
}

export default App;

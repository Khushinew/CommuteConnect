
import { useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./ShareWayMap.css";

const center = [22.3072, 73.1812];

const createIcon = (emoji, className) =>
  L.divIcon({
    className: "shareway-marker-wrapper",
    html: `<div class="shareway-marker ${className}">${emoji}</div>`,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
  });

const passengerIcon = createIcon("📍", "pickup-marker");
const driverIcon = createIcon("🚕", "driver-marker");
const destinationIcon = createIcon("🏁", "destination-marker");

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(event) {
      onMapClick?.([
        event.latlng.lat,
        event.latlng.lng,
      ]);
    },
  });

  return null;
}

function ShareWayMap({
  role = "passenger",
  onLocationSelect,
}) {
  const [selectedLocation, setSelectedLocation] = useState(null);

  const handleMapClick = (coordinates) => {
    setSelectedLocation(coordinates);
    onLocationSelect?.(coordinates);
  };

  const demoDrivers = [
    { position: [22.3105, 73.1785], name: "Nearby Auto 01" },
    { position: [22.3035, 73.1855], name: "Nearby Auto 02" },
    { position: [22.3150, 73.1880], name: "Nearby Taxi 03" },
  ];

  const demoPickup = [22.3072, 73.1812];
  const demoDestination = [22.3200, 73.1950];

  return (
    <div className="shareway-map-container">
      <div className="map-top-label">
        <span className="map-live-dot"></span>
        {role === "driver"
          ? "DRIVER MAP"
          : "EXPLORE NEARBY RIDES"}
      </div>

      <MapContainer
        center={center}
        zoom={14}
        scrollWheelZoom={true}
        className="shareway-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler onMapClick={handleMapClick} />

        {role === "passenger" && (
          <>
            {demoDrivers.map((driver, index) => (
              <Marker
                key={index}
                position={driver.position}
                icon={driverIcon}
              >
                <Popup>{driver.name} · Demo location</Popup>
              </Marker>
            ))}

            <Marker
              position={demoPickup}
              icon={passengerIcon}
            >
              <Popup>Pickup point · Demo</Popup>
            </Marker>

            <Marker
              position={demoDestination}
              icon={destinationIcon}
            >
              <Popup>Destination · Demo</Popup>
            </Marker>

            <Polyline
              positions={[demoPickup, demoDestination]}
              pathOptions={{
                color: "#16845b",
                weight: 5,
                opacity: 0.8,
                dashArray: "10 10",
              }}
            />
          </>
        )}

        {role === "driver" && (
          <>
            <Marker position={center} icon={driverIcon}>
              <Popup>Your current demo location</Popup>
            </Marker>

            {demoDrivers.map((driver, index) => (
              <Marker
                key={index}
                position={driver.position}
                icon={passengerIcon}
              >
                <Popup>Passenger pickup point {index + 1}</Popup>
              </Marker>
            ))}

            <Circle
              center={center}
              radius={1200}
              pathOptions={{
                color: "#e28a36",
                fillColor: "#e28a36",
                fillOpacity: 0.08,
              }}
            />
          </>
        )}

        {selectedLocation && (
          <Marker position={selectedLocation} icon={destinationIcon}>
            <Popup>Selected map location</Popup>
          </Marker>
        )}
      </MapContainer>

      <div className="map-instruction">
        Click anywhere on the map to select a location
      </div>
    </div>
  );
}

export default ShareWayMap;

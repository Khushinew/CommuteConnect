
import { useState, useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./ShareWayMap.css";

const center = [22.3072, 73.1812];

const demoDrivers = [
  { position: [22.3105, 73.1785], name: "Nearby Auto 01" },
  { position: [22.3035, 73.1855], name: "Nearby Auto 02" },
  { position: [22.3150, 73.1880], name: "Nearby Taxi 03" },
];

const demoRequests = [
  {
    id: "demo-1",
    name: "Passenger A",
    pickup: "Alkapuri",
    destination: "Akota",
    seats: 2,
    fare: 48,
    position: [22.3105, 73.1785],
  },
  {
    id: "demo-2",
    name: "Passenger B",
    pickup: "Fatehgunj",
    destination: "Sayajigunj",
    seats: 1,
    fare: 62,
    position: [22.3035, 73.1855],
  },
  {
    id: "demo-3",
    name: "Passenger C",
    pickup: "Manjalpur",
    destination: "Akota",
    seats: 2,
    fare: 84,
    position: [22.3150, 73.1880],
  },
];

const fallbackPositions = [
  [22.3105, 73.1785],
  [22.3035, 73.1855],
  [22.3150, 73.1880],
  [22.2995, 73.1775],
  [22.3190, 73.1900],
];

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

function MapViewportTracker({ onViewportChange, fullscreen }) {
  const map = useMap();

  useMapEvents({
    zoomend() {
      onViewportChange(map.getZoom(), map.getBounds());
    },
    moveend() {
      onViewportChange(map.getZoom(), map.getBounds());
    },
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
      onViewportChange(map.getZoom(), map.getBounds());
    }, 250);

    return () => clearTimeout(timer);
  }, [fullscreen, map, onViewportChange]);

  return null;
}

function ShareWayMap({
  role = "passenger",
  onLocationSelect,
  requests,
  onAcceptRequest,
  driverLocation,
  pickupLocation,
  destinationLocation,
  selectedVehicle,
  selectedVehiclePosition
}) {
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [currentZoom, setCurrentZoom] = useState(14);
  const [visibleBounds, setVisibleBounds] = useState(null);

  const mapShellRef = useRef(null);

  const isDriver = role === "driver";
  const isTracking = role === "tracking";

  const mapCenter = isTracking
    ? driverLocation || pickupLocation || center
    : center;

  const activeRequests = useMemo(() => {
    const sourceRequests =
      requests !== undefined ? requests : demoRequests;

    return sourceRequests.map((request, index) => ({
      ...request,
      position:
        request.position ||
        request.coordinates ||
        fallbackPositions[index % fallbackPositions.length],
    }));
  }, [requests]);

  const handleMapClick = (coordinates) => {
    setSelectedLocation(coordinates);
    onLocationSelect?.(coordinates);
  };

  const handleViewportChange = (zoom, bounds) => {
    setCurrentZoom(zoom);
    setVisibleBounds(bounds);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await mapShellRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch (error) {
      console.error("Fullscreen could not be opened:", error);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setFullscreen(
        document.fullscreenElement === mapShellRef.current
      );
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  const nearbyRequests =
    isDriver && currentZoom >= 15 && visibleBounds
      ? activeRequests.filter((request) =>
          visibleBounds.contains(request.position)
        )
      : [];

  return (
    <div
      ref={mapShellRef}
      className={`shareway-map-container ${
        fullscreen ? "shareway-map-fullscreen" : ""
      }`}
    >
      <div className="map-top-label">
        <span className="map-live-dot"></span>

        {isTracking
          ? "DRIVER TRACKING"
          : isDriver
            ? "DRIVER MAP"
            : "EXPLORE NEARBY RIDES"}
      </div>

      <button
        type="button"
        className="shareway-fullscreen-button"
        onClick={toggleFullscreen}
      >
        {fullscreen ? "✕ Exit Full Screen" : "⛶ Full Screen"}
      </button>

      {isDriver && (
        <div className="shareway-request-indicator">
          {currentZoom >= 15
            ? `${nearbyRequests.length} nearby request${
                nearbyRequests.length === 1 ? "" : "s"
              } in this area`
            : "Zoom in to discover nearby ride requests"}
        </div>
      )}

      <MapContainer
        center={mapCenter}
        zoom={14}
        scrollWheelZoom={true}
        className="shareway-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler onMapClick={handleMapClick} />

        <MapViewportTracker
          onViewportChange={handleViewportChange}
          fullscreen={fullscreen}
        />

        {isTracking && (
          <>
            {driverLocation && (
              <Marker
                position={driverLocation}
                icon={driverIcon}
              >
                <Popup>Driver's current location</Popup>
              </Marker>
            )}

            {pickupLocation && (
              <Marker
                position={pickupLocation}
                icon={passengerIcon}
              >
                <Popup>Passenger pickup location</Popup>
              </Marker>
            )}

            {destinationLocation && (
              <Marker
                position={destinationLocation}
                icon={destinationIcon}
              >
                <Popup>Passenger destination</Popup>
              </Marker>
            )}

            {driverLocation && pickupLocation && (
              <Polyline
                positions={[
                  driverLocation,
                  pickupLocation,
                ]}
                pathOptions={{
                  color: "#16845b",
                  weight: 5,
                  opacity: 0.8,
                }}
              />
            )}
          </>
        )}

        {!isTracking && !isDriver && (
          <>
            {selectedVehicle ? (
              selectedVehiclePosition && (
                <Marker
                  position={selectedVehiclePosition}
                  icon={driverIcon}
                >
                  <Popup>
                    <strong>{selectedVehicle.name}</strong>
                    <br />
                    Driver: {selectedVehicle.driver}
                    <br />
                    <strong>Selected ride</strong>
                  </Popup>
                </Marker>
              )
            ) : (
              demoDrivers.map((driver, index) => (
                <Marker
                  key={index}
                  position={driver.position}
                  icon={driverIcon}
                >
                  <Popup>
                    {driver.name} · Demo location
                  </Popup>
                </Marker>
              ))
            )}

            <Marker
              position={[22.3072, 73.1812]}
              icon={passengerIcon}
            >
              <Popup>Pickup point · Demo</Popup>
            </Marker>

            <Marker
              position={[22.3200, 73.1950]}
              icon={destinationIcon}
            >
              <Popup>Destination · Demo</Popup>
            </Marker>

            <Polyline
              positions={[
                [22.3072, 73.1812],
                [22.3200, 73.1950],
              ]}
              pathOptions={{
                color: "#16845b",
                weight: 5,
                opacity: 0.8,
                dashArray: "10 10",
              }}
            />
          </>
        )}

        {isDriver && (
          <>
            <Marker position={center} icon={driverIcon}>
              <Popup>Your current demo location</Popup>
            </Marker>

            <Circle
              center={center}
              radius={1200}
              pathOptions={{
                color: "#e28a36",
                fillColor: "#e28a36",
                fillOpacity: 0.08,
              }}
            />

            {nearbyRequests.map((request) => (
              <Marker
                key={request.id}
                position={request.position}
                icon={passengerIcon}
              >
                <Popup>
                  <div className="shareway-request-popup">
                    <span className="shareway-popup-tag">
                      NEW RIDE REQUEST
                    </span>

                    <h3>{request.name || "Passenger"}</h3>

                    <div className="shareway-popup-route">
                      <p>
                        <strong>Pickup:</strong>{" "}
                        {request.pickup || "Not provided"}
                      </p>

                      <p>
                        <strong>Destination:</strong>{" "}
                        {request.destination || "Not provided"}
                      </p>
                    </div>

                    <div className="shareway-popup-details">
                      <span>
                        👥 {request.seats ?? request.passengers ?? 1} passenger(s)
                      </span>

                      <strong>₹{request.fare ?? 0}</strong>
                    </div>

                    <button
                      type="button"
                      className="shareway-popup-accept"
                      onClick={() =>
                        onAcceptRequest?.(request.id)
                      }
                      disabled={!onAcceptRequest}
                    >
                      Accept Request
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </>
        )}

        {selectedLocation && !isTracking && (
          <Marker
            position={selectedLocation}
            icon={destinationIcon}
          >
            <Popup>Selected map location</Popup>
          </Marker>
        )}
      </MapContainer>

      <div className="map-instruction">
        {isTracking
          ? "Track the driver's position and passenger pickup location"
          : isDriver
            ? "Zoom in and select a passenger marker to view the ride request"
            : "Click anywhere on the map to select a location"}
      </div>
    </div>
  );
}

export default ShareWayMap;


import { useState } from "react";
import ShareWayMap from "../../components/ShareWayMap";
import AvailableVehicles from "../../components/AvailableVehicles/AvailableVehicles";
import { vehicles } from "../../components/AvailableVehicles/vehicles";
import {
  getSelectedVehicleId,
  selectRide
} from "./rideStorage";
import "./PassengerPages.css";

const fallbackPositions = [
  [22.3105, 73.1785],
  [22.3035, 73.1855],
  [22.3150, 73.1880],
  [22.2995, 73.1775],
  [22.3190, 73.1900]
];

function FindRide({ onViewRequests }) {
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [passengers, setPassengers] = useState("1");
  const [searched, setSearched] = useState(false);
  const [message, setMessage] = useState("");

  const [selectedVehicleId, setSelectedVehicleId] = useState(
    getSelectedVehicleId
  );

  const [selectedVehicle, setSelectedVehicle] = useState(() => {
    const savedId = getSelectedVehicleId();

    return (
      vehicles.find(
        (vehicle) => String(vehicle.id) === String(savedId)
      ) || null
    );
  });

  const selectedVehicleIndex = vehicles.findIndex(
    (vehicle) =>
      String(vehicle.id) === String(selectedVehicleId)
  );

  const selectedVehiclePosition = selectedVehicle
    ? selectedVehicle.position ||
      selectedVehicle.coordinates ||
      fallbackPositions[
        Math.max(selectedVehicleIndex, 0) % fallbackPositions.length
      ]
    : null;

  const handleSearch = (event) => {
    event.preventDefault();

    if (!pickup.trim() || !destination.trim()) {
      setMessage("Please enter both locations.");
      setSearched(false);
      return;
    }

    if (
      pickup.trim().toLowerCase() ===
      destination.trim().toLowerCase()
    ) {
      setMessage("Pickup and destination cannot be the same.");
      setSearched(false);
      return;
    }

    setMessage("");
    setSearched(true);
  };

  const handleSelectVehicle = (vehicle) => {
    if (!pickup.trim() || !destination.trim()) {
      setMessage(
        "Please enter your pickup and destination first."
      );
      return;
    }

    if (
      pickup.trim().toLowerCase() ===
      destination.trim().toLowerCase()
    ) {
      setMessage("Pickup and destination cannot be the same.");
      return;
    }

    selectRide(vehicle, {
      from: pickup.trim(),
      to: destination.trim(),
      passengers
    });

    setSelectedVehicleId(String(vehicle.id));
    setSelectedVehicle(vehicle);
    setMessage("Ride request saved successfully.");
  };

  return (
    <div className="passenger-page-content">
      <div className="passenger-page-heading">
        <span className="passenger-section-kicker">
          YOUR NEXT JOURNEY
        </span>

        <h1>Find your perfect ride.</h1>

        <p>
          Enter your route and explore shared ride options.
        </p>
      </div>

      <div className="passenger-page-card">
        <form onSubmit={handleSearch}>
          <div className="passenger-page-form-grid">
            <div>
              <label>Pickup location</label>

              <input
                type="text"
                value={pickup}
                onChange={(event) => {
                  setPickup(event.target.value);
                  setMessage("");
                }}
                placeholder="Enter pickup location"
                required
              />
            </div>

            <div>
              <label>Destination</label>

              <input
                type="text"
                value={destination}
                onChange={(event) => {
                  setDestination(event.target.value);
                  setMessage("");
                }}
                placeholder="Enter destination"
                required
              />
            </div>

            <div>
              <label>Number of passengers</label>

              <select
                value={passengers}
                onChange={(event) =>
                  setPassengers(event.target.value)
                }
              >
                {[1, 2, 3, 4, 5, 6].map((number) => (
                  <option key={number} value={number}>
                    {number} {number === 1 ? "Person" : "People"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="passenger-page-note">
            Your booking date and time will be recorded when your ride is requested.
          </p>

          <button
            className="passenger-page-button"
            type="submit"
          >
            Search matching rides →
          </button>

          {message && (
            <p className="passenger-notice">{message}</p>
          )}
        </form>
      </div>

      {searched && (
        <>
          <div className="passenger-page-heading find-ride-results-heading">
            <span className="passenger-section-kicker">
              RIDE DISCOVERY
            </span>

            <h2>Explore nearby rides</h2>

            <p>
              {pickup} → {destination}
            </p>
          </div>

          <div className="find-ride-map-shell">
            <ShareWayMap
              role="passenger"
              selectedVehicle={selectedVehicle}
              selectedVehiclePosition={selectedVehiclePosition}
            />

            <AvailableVehicles
              selectedVehicleId={selectedVehicleId}
              onSelectVehicle={handleSelectVehicle}
              onViewAll={onViewRequests}
            />
          </div>

          {selectedVehicle && (
            <div className="find-ride-selection-message">
              <strong>{selectedVehicle.name} selected</strong>

              <p>
                Driver: {selectedVehicle.driver} · Estimated fare: ₹{selectedVehicle.fare}
              </p>

              <span>
                Your request is pending. Open My Ride Requests to check its status.
              </span>
            </div>
          )}

          <p className="passenger-page-note">
            Vehicle details and fares are currently demonstration data.
            Actual driver availability and acceptance require backend integration.
          </p>
        </>
      )}
    </div>
  );
}

export default FindRide;

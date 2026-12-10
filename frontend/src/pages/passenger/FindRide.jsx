
import { useEffect, useState } from "react";
import {
  Home,
  GraduationCap,
  MapPin
} from "lucide-react";

import ShareWayMap from "../../components/ShareWayMap";
import AvailableVehicles from "../../components/AvailableVehicles/AvailableVehicles";
import { vehicles } from "../../components/AvailableVehicles/vehicles";
import {
  getSelectedVehicleId,
  selectRide
} from "./rideStorage";
import "./PassengerPages.css";

const SAVED_PLACES_KEY = "shareway_saved_places";

const fallbackPositions = [
  [22.3105, 73.1785],
  [22.3035, 73.1855],
  [22.3150, 73.1880],
  [22.2995, 73.1775],
  [22.3190, 73.1900]
];

function getSavedPlaces() {
  try {
    const saved = localStorage.getItem(SAVED_PLACES_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to load saved places:", error);
    return [];
  }
}

function getPlaceIcon(name) {
  const value = name.toLowerCase();

  if (value.includes("home")) {
    return <Home size={18} />;
  }

  if (
    value.includes("college") ||
    value.includes("school") ||
    value.includes("university")
  ) {
    return <GraduationCap size={18} />;
  }

  return <MapPin size={18} />;
}

function FindRide({ onViewRequests }) {
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [passengers, setPassengers] = useState("1");
  const [searched, setSearched] = useState(false);
  const [message, setMessage] = useState("");

  const [savedPlaces, setSavedPlaces] = useState(getSavedPlaces);
  const [showPickupSuggestions, setShowPickupSuggestions] = useState(false);

  const [selectedVehicleId, setSelectedVehicleId] = useState(() => {
    const savedId = getSelectedVehicleId();

    const savedVehicle = vehicles.find(
      (vehicle) => String(vehicle.id) === String(savedId)
    );

    return savedVehicle && Number(savedVehicle.availableSeats) >= 1
      ? String(savedVehicle.id)
      : null;
  });

  useEffect(() => {
    const refreshSavedPlaces = () => {
      setSavedPlaces(getSavedPlaces());
    };

    window.addEventListener("storage", refreshSavedPlaces);

    return () => {
      window.removeEventListener("storage", refreshSavedPlaces);
    };
  }, []);

  const matchingSavedPlaces = savedPlaces.filter((place) => {
    const searchText = pickup.trim().toLowerCase();

    return (
      !searchText ||
      place.name?.toLowerCase().includes(searchText) ||
      place.address?.toLowerCase().includes(searchText)
    );
  });

  const selectedVehicle = vehicles.find(
    (vehicle) =>
      String(vehicle.id) === String(selectedVehicleId) &&
      Number(vehicle.availableSeats) >= Number(passengers)
  ) || null;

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

  const handlePassengerChange = (event) => {
    setPassengers(event.target.value);
    setSelectedVehicleId(null);
    setMessage("");
  };

  const handleSavedPlaceSelect = (place) => {
    setPickup(place.address);
    setShowPickupSuggestions(false);
    setMessage("");
    setSearched(false);
  };

  const handleSearch = (event) => {
    event.preventDefault();

    setShowPickupSuggestions(false);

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

    const passengerCount = Number(passengers);

    if (
      !Number.isInteger(passengerCount) ||
      passengerCount < 1 ||
      passengerCount > 4
    ) {
      setMessage("Please select between 1 and 4 passengers.");
      setSearched(false);
      return;
    }

    if (
      selectedVehicle &&
      Number(selectedVehicle.availableSeats) < passengerCount
    ) {
      setSelectedVehicleId(null);
      setMessage("Please select a vehicle with enough available seats.");
      setSearched(false);
      return;
    }

    setMessage("");
    setSearched(true);
  };

  const handleSelectVehicle = (vehicle) => {
    const passengerCount = Number(passengers);
    const availableSeats = Number(vehicle.availableSeats);

    if (!pickup.trim() || !destination.trim()) {
      setMessage("Please enter your pickup and destination first.");
      return;
    }

    if (
      pickup.trim().toLowerCase() ===
      destination.trim().toLowerCase()
    ) {
      setMessage("Pickup and destination cannot be the same.");
      return;
    }

    if (
      !Number.isInteger(passengerCount) ||
      passengerCount < 1 ||
      passengerCount > 4
    ) {
      setMessage("Please select between 1 and 4 passengers.");
      return;
    }

    if (availableSeats < passengerCount) {
      setMessage(
        `This vehicle has only ${availableSeats} available seats. Please select a vehicle with at least ${passengerCount} seats.`
      );
      return;
    }

    selectRide(vehicle, {
      from: pickup.trim(),
      to: destination.trim(),
      passengers: passengerCount
    });

    setSelectedVehicleId(String(vehicle.id));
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
            <div className="pickup-suggestion-wrapper">
              <label>Pickup location</label>

              <input
                type="text"
                value={pickup}
                onFocus={() => setShowPickupSuggestions(true)}
                onChange={(event) => {
                  setPickup(event.target.value);
                  setMessage("");
                  setSearched(false);
                  setShowPickupSuggestions(true);
                }}
                placeholder="Enter pickup location"
                autoComplete="off"
                required
              />

              {showPickupSuggestions && (
                <div className="pickup-suggestions">
                  <div className="pickup-suggestions-heading">
                    SAVED PLACES
                  </div>

                  {matchingSavedPlaces.length > 0 ? (
                    matchingSavedPlaces.map((place) => (
                      <button
                        type="button"
                        className="pickup-suggestion-item"
                        key={place.id}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => handleSavedPlaceSelect(place)}
                      >
                        <span className="pickup-suggestion-icon">
                          {getPlaceIcon(place.name || "")}
                        </span>

                        <span className="pickup-suggestion-details">
                          <strong>{place.name}</strong>
                          <small>{place.address}</small>
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="pickup-no-suggestions">
                      No matching saved places found.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label>Destination</label>

              <input
                type="text"
                value={destination}
                onChange={(event) => {
                  setDestination(event.target.value);
                  setMessage("");
                  setSearched(false);
                }}
                placeholder="Enter destination"
                required
              />
            </div>

            <div>
              <label>Number of passengers</label>

              <select
                value={passengers}
                onChange={handlePassengerChange}
              >
                {[1, 2, 3, 4].map((number) => (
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
              passengers={Number(passengers)}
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

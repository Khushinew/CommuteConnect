
import { useCallback, useEffect, useState } from "react";
import {
  Home,
  GraduationCap,
  MapPin,
  LoaderCircle,
  LocateFixed,
  XCircle
} from "lucide-react";

import ShareWayMap from "../../components/ShareWayMap";
import AvailableVehicles from "../../components/AvailableVehicles/AvailableVehicles";

import { selectRide } from "./rideStorage";

import {
  createPassengerRequest,
  getActivePassengerRequest,
  cancelPassengerRequest
} from "../../services/passengerApi";

import "./PassengerPages.css";

const API_BASE_URL = "http://127.0.0.1:8000";
const SAVED_PLACES_KEY = "shareway_saved_places";
const VADODARA_BBOX = "73.05,22.20,73.30,22.45";

function getSavedPlaces() {
  try {
    const saved = localStorage.getItem(SAVED_PLACES_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed)
      ? parsed.filter((place) => place && (place.name || place.address))
      : [];
  } catch (error) {
    console.error("Unable to load saved places:", error);
    return [];
  }
}

function getPlaceIcon(name) {
  const value = String(name || "").toLowerCase();

  if (value.includes("home")) return <Home size={18} />;

  if (
    value.includes("college") ||
    value.includes("school") ||
    value.includes("university")
  ) {
    return <GraduationCap size={18} />;
  }

  return <MapPin size={18} />;
}

function formatLocation(feature) {
  const properties = feature?.properties || {};

  const name =
    properties.name ||
    properties.street ||
    properties.locality ||
    properties.district ||
    properties.city ||
    "Unknown location";

  const details = [
    properties.street && properties.street !== name
      ? properties.street
      : null,
    properties.locality,
    properties.district,
    properties.city,
    properties.state,
    properties.country
  ].filter(Boolean);

  const uniqueDetails = [...new Set(details)];

  return {
    name,
    address: uniqueDetails.join(", ") || name,
    label: [...new Set([name, ...uniqueDetails])].join(", "),
    coordinates: feature?.geometry?.coordinates || null
  };
}

function normalizePassengerRequest(request) {
  if (!request) return null;

  return {
    ...request,
    pickup: request.pickup || request.pickup_location || "",
    destination:
      request.destination || request.destination_location || "",
    passenger_count: request.passenger_count || 1
  };
}

function getCoordinates(place) {
  if (!place) return null;

  // Saved places may store coordinates in different formats.
  if (
    Array.isArray(place.coordinates) &&
    place.coordinates.length >= 2
  ) {
    return {
      longitude: Number(place.coordinates[0]),
      latitude: Number(place.coordinates[1])
    };
  }

  const latitude = Number(
    place.latitude ?? place.lat
  );

  const longitude = Number(
    place.longitude ?? place.lon ?? place.lng
  );

  if (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
  ) {
    return { latitude, longitude };
  }

  return null;
}

function LocationAutocomplete({
  label,
  value,
  onChange,
  onSelectLocation,
  placeholder,
  savedPlaces = [],
  onSelectSavedPlace,
  onOpen,
  onUseCurrentLocation,
  locationLoading = false,
  locationError = "",
  vadodaraOnly = false
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);

  const searchText = String(value || "").trim();

  useEffect(() => {
    if (!showSuggestions || searchText.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const delay = setTimeout(async () => {
      try {
        setLoading(true);

        const url = new URL("https://photon.komoot.io/api/");

        url.searchParams.set("q", searchText);
        url.searchParams.set("limit", vadodaraOnly ? "15" : "10");
        url.searchParams.set("lat", "22.3072");
        url.searchParams.set("lon", "73.1812");
        url.searchParams.set("lang", "en");
        url.searchParams.set("zoom", "11");
        url.searchParams.set("dedupe", "1");

        if (vadodaraOnly) {
          url.searchParams.set("bbox", VADODARA_BBOX);
        }

        const response = await fetch(url.toString(), {
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error("Unable to search locations.");
        }

        const data = await response.json();

        const results = (data.features || [])
          .map(formatLocation)
          .filter((place) => {
            if (!place.label) return false;

            if (!vadodaraOnly) return true;

            if (!place.coordinates || place.coordinates.length < 2) {
              return false;
            }

            const longitude = Number(place.coordinates[0]);
            const latitude = Number(place.coordinates[1]);

            const [minLon, minLat, maxLon, maxLat] =
              VADODARA_BBOX.split(",").map(Number);

            return (
              longitude >= minLon &&
              longitude <= maxLon &&
              latitude >= minLat &&
              latitude <= maxLat
            );
          });

        if (!controller.signal.aborted) {
          setSuggestions(results);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Location search error:", error);

          if (!controller.signal.aborted) {
            setSuggestions([]);
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(delay);
      controller.abort();
    };
  }, [searchText, showSuggestions, vadodaraOnly]);

  const handleSelectLocation = (place) => {
    if (onSelectLocation) {
      onSelectLocation(place);
    } else {
      onChange(place.label);
    }

    setSuggestions([]);
    setShowSuggestions(false);
  };

  const handleSelectSavedPlace = (place) => {
    if (onSelectSavedPlace) {
      onSelectSavedPlace(place);
    } else {
      onChange(place.address || place.name);
    }

    setSuggestions([]);
    setShowSuggestions(false);
  };

  return (
    <div className="pickup-suggestion-wrapper location-autocomplete">
      <label>{label}</label>

      <input
        type="text"
        value={value}
        onFocus={() => {
          onOpen?.();
          setShowSuggestions(true);
        }}
        onChange={(event) => {
          onChange(event.target.value);
          setShowSuggestions(true);
        }}
        onBlur={() => {
          setTimeout(() => setShowSuggestions(false), 180);
        }}
        placeholder={placeholder}
        autoComplete="off"
        required
      />

      {onUseCurrentLocation && (
        <div style={{ marginTop: "8px" }}>
          <button
            type="button"
            onClick={onUseCurrentLocation}
            disabled={locationLoading}
            className="current-location-btn"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
              padding: "7px 0",
              border: "none",
              background: "transparent",
              color: "#24865b",
              fontSize: "13px",
              fontWeight: 600,
              cursor: locationLoading ? "wait" : "pointer",
              opacity: locationLoading ? 0.65 : 1
            }}
          >
            {locationLoading ? (
              <LoaderCircle size={17} className="location-loader" />
            ) : (
              <LocateFixed size={17} />
            )}

            {locationLoading
              ? "Detecting your location..."
              : "Use my current location"}
          </button>

          {locationError && (
            <p style={{
              color: "#d9534f",
              fontSize: "12px",
              margin: "4px 0"
            }}>
              {locationError}
            </p>
          )}
        </div>
      )}

      {showSuggestions && (
        <div className="pickup-suggestions location-suggestions">
          {savedPlaces.length > 0 && (
            <>
              <div className="pickup-suggestions-heading">
                SAVED PLACES
              </div>

              {savedPlaces.map((place, index) => (
                <button
                  type="button"
                  className="pickup-suggestion-item"
                  key={`${place.id ?? "place"}-${place.name ?? ""}-${index}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleSelectSavedPlace(place)}
                >
                  <span className="pickup-suggestion-icon">
                    {getPlaceIcon(place.name)}
                  </span>

                  <span className="pickup-suggestion-details">
                    <strong>{place.name || "Saved place"}</strong>
                    <small>{place.address || "Address unavailable"}</small>
                  </span>
                </button>
              ))}
            </>
          )}

          {searchText.length >= 2 && (
            <>
              <div className="pickup-suggestions-heading">
                {vadodaraOnly
                  ? "VADODARA DESTINATIONS"
                  : "SEARCH LOCATIONS"}
              </div>

              {loading && (
                <div className="location-search-status">
                  <LoaderCircle size={16} className="location-loader" />
                  Searching locations...
                </div>
              )}

              {!loading &&
                suggestions.map((place, index) => (
                  <button
                    type="button"
                    className="pickup-suggestion-item"
                    key={`${place.label}-${index}`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleSelectLocation(place)}
                  >
                    <span className="pickup-suggestion-icon">
                      <MapPin size={18} />
                    </span>

                    <span className="pickup-suggestion-details">
                      <strong>{place.name}</strong>
                      <small>{place.address}</small>
                    </span>
                  </button>
                ))}

              {!loading && suggestions.length === 0 && (
                <p className="pickup-no-suggestions">
                  No matching locations found in the Vadodara search area.
                  Try another spelling.
                </p>
              )}
            </>
          )}

          {searchText.length < 2 && savedPlaces.length === 0 && (
            <p className="pickup-no-suggestions">
              Type at least 2 characters to search locations.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function FindRide({ onViewRequests, user, refreshTrigger }) {
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [passengers, setPassengers] = useState("1");

  const [pickupCoordinates, setPickupCoordinates] = useState(null);

  const [searched, setSearched] = useState(false);
  const [nearbyDrivers, setNearbyDrivers] = useState([]);
  const [searchingDrivers, setSearchingDrivers] = useState(false);

  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [savedPlaces, setSavedPlaces] = useState(getSavedPlaces);

  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");

  const [selectedVehicleId, setSelectedVehicleId] = useState(null);

  const [activeRequest, setActiveRequest] = useState(null);
  const [isNewlyCreatedRequest, setIsNewlyCreatedRequest] = useState(false);

  const [checkingActiveRequest, setCheckingActiveRequest] = useState(true);
  const [activeRequestCheckFailed, setActiveRequestCheckFailed] = useState(false);
  const [cancellingRequest, setCancellingRequest] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadPreviousRequest = async () => {
      if (!user?.shareway_id) {
        setActiveRequest(null);
        setIsNewlyCreatedRequest(false);
        setActiveRequestCheckFailed(true);
        setCheckingActiveRequest(false);
        setMessage("Passenger account information is missing. Please log in again.");
        return;
      }

      setCheckingActiveRequest(true);
      setActiveRequestCheckFailed(false);

      try {
        const request = await getActivePassengerRequest(user.shareway_id);

        if (isMounted) {
          setActiveRequest(normalizePassengerRequest(request));
          setIsNewlyCreatedRequest(false);
          setActiveRequestCheckFailed(false);
          setSearched(false);
          setNearbyDrivers([]);
          setSelectedVehicleId(null);
          setMessage("");
        }
      } catch (error) {
        console.error("Unable to check previous requests:", error);

        if (isMounted) {
          setActiveRequestCheckFailed(true);
          setMessage(
            "Unable to check your previous ride requests. Please try again."
          );
        }
      } finally {
        if (isMounted) {
          setCheckingActiveRequest(false);
        }
      }
    };

    loadPreviousRequest();

    return () => {
      isMounted = false;
    };
  }, [user?.shareway_id, refreshTrigger]);

  const detectCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError("Location detection is not supported by your browser.");
      return;
    }

    setLocationLoading(true);
    setLocationError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setPickupCoordinates({ latitude, longitude });

        try {
          const response = await fetch(
            `https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}`
          );

          if (!response.ok) {
            throw new Error("Unable to fetch your address.");
          }

          const data = await response.json();
          const properties = data.features?.[0]?.properties;

          if (properties) {
            const addressParts = [
              properties.name,
              properties.street,
              properties.locality,
              properties.district,
              properties.city,
              properties.state,
              properties.country
            ].filter(Boolean);

            setPickup(
              [...new Set(addressParts)].join(", ") ||
              `${latitude}, ${longitude}`
            );
          } else {
            setPickup(`${latitude}, ${longitude}`);
          }

          setSearched(false);
          setNearbyDrivers([]);
          setSelectedVehicleId(null);
          setMessage("");
        } catch (error) {
          console.error("Reverse geocoding error:", error);

          setPickup(`${latitude}, ${longitude}`);
          setLocationError(
            "Address could not be found. Your GPS coordinates have been added instead."
          );
        } finally {
          setLocationLoading(false);
        }
      },
      (error) => {
        setLocationLoading(false);

        if (error.code === 1) {
          setLocationError(
            "Location permission denied. Allow location access in your browser settings."
          );
        } else if (error.code === 2) {
          setLocationError(
            "Your current location could not be detected. Please try again."
          );
        } else {
          setLocationError("Location request timed out. Please try again.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 30000
      }
    );
  }, []);

  const refreshSavedPlaces = useCallback(() => {
    setSavedPlaces(getSavedPlaces());
  }, []);

  useEffect(() => {
    window.addEventListener("storage", refreshSavedPlaces);
    window.addEventListener(
      "shareway-saved-places-updated",
      refreshSavedPlaces
    );
    window.addEventListener("focus", refreshSavedPlaces);

    return () => {
      window.removeEventListener("storage", refreshSavedPlaces);
      window.removeEventListener(
        "shareway-saved-places-updated",
        refreshSavedPlaces
      );
      window.removeEventListener("focus", refreshSavedPlaces);
    };
  }, [refreshSavedPlaces]);

  const selectedVehicle = nearbyDrivers.find(
    (driver) => String(driver.id) === String(selectedVehicleId)
  ) || null;

  const selectedVehiclePosition = selectedVehicle
    ? [
        Number(selectedVehicle.latitude),
        Number(selectedVehicle.longitude)
      ]
    : null;

  const handlePassengerChange = (event) => {
    setPassengers(event.target.value);
    setSelectedVehicleId(null);
    setMessage("");
    setSearched(false);
    setNearbyDrivers([]);
  };

  const handlePickupChange = (value) => {
    setPickup(value);
    setPickupCoordinates(null);
    setLocationError("");
    setMessage("");
    setSearched(false);
    setNearbyDrivers([]);
    setSelectedVehicleId(null);
  };

  const handlePickupLocationSelect = (place) => {
    setPickup(place.label);
    setPickupCoordinates(
      place.coordinates
        ? {
            longitude: Number(place.coordinates[0]),
            latitude: Number(place.coordinates[1])
          }
        : null
    );
    setLocationError("");
    setMessage("");
    setSearched(false);
    setNearbyDrivers([]);
    setSelectedVehicleId(null);
  };

  const handleSavedPlaceSelect = (place) => {
    setPickup(place.address || place.name || "");
    setPickupCoordinates(getCoordinates(place));
    setLocationError("");
    setMessage("");
    setSearched(false);
    setNearbyDrivers([]);
    setSelectedVehicleId(null);
  };

  const handleDestinationChange = (value) => {
    setDestination(value);
    setMessage("");
    setSearched(false);
    setNearbyDrivers([]);
    setSelectedVehicleId(null);
  };

  const handleSearch = async (event) => {
    event.preventDefault();

    if (
      isSubmitting ||
      searchingDrivers ||
      checkingActiveRequest ||
      activeRequestCheckFailed
    ) {
      return;
    }

    if (activeRequest) {
      setMessage(
        "You already have a previous ride request that is still active. Cancel that request before booking another ride."
      );
      return;
    }

    if (!pickup.trim() || !destination.trim()) {
      setMessage("Please enter both locations.");
      return;
    }

    if (
      pickup.trim().toLowerCase() ===
      destination.trim().toLowerCase()
    ) {
      setMessage("Pickup and destination cannot be the same.");
      return;
    }

    const passengerCount = Number(passengers);

    if (
      !Number.isInteger(passengerCount) ||
      passengerCount < 1 ||
      passengerCount > 4
    ) {
      setMessage("Please select between 1 and 4 passengers.");
      return;
    }

    let coordinates = pickupCoordinates;

    // If a saved place has no stored coordinates, try geocoding its address.
    if (!coordinates) {
      try {
        const url = new URL("https://photon.komoot.io/api/");
        url.searchParams.set("q", pickup.trim());
        url.searchParams.set("limit", "1");
        url.searchParams.set("lat", "22.3072");
        url.searchParams.set("lon", "73.1812");

        const response = await fetch(url.toString());

        if (response.ok) {
          const data = await response.json();
          const result = data.features?.[0]?.geometry?.coordinates;

          if (result?.length >= 2) {
            coordinates = {
              longitude: Number(result[0]),
              latitude: Number(result[1])
            };
            setPickupCoordinates(coordinates);
          }
        }
      } catch (error) {
        console.error("Pickup geocoding error:", error);
      }
    }

    if (
      !coordinates ||
      !Number.isFinite(coordinates.latitude) ||
      !Number.isFinite(coordinates.longitude)
    ) {
      setMessage(
        "We couldn't identify the pickup coordinates. Please select a pickup from the location suggestions or use your current location."
      );
      setSearched(false);
      return;
    }

    setMessage("");
    setNearbyDrivers([]);
    setSelectedVehicleId(null);
    setSearchingDrivers(true);
    setSearched(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/driver-location/nearby`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            latitude: coordinates.latitude,
            longitude: coordinates.longitude,
            passenger_count: passengerCount
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to search for nearby drivers."
        );
      }

      setNearbyDrivers(
        Array.isArray(data.drivers)
          ? data.drivers.map((driver) => ({
              ...driver,
              id: driver.driver_id || driver.id,
              availableSeats: Number(
                driver.availableSeats ?? driver.available_seats ?? 0
              ),
              name: driver.vehicle_type || driver.name || "Vehicle",
              driver: driver.driver || "Driver"
            }))
          : []
      );

      if (!data.drivers?.length) {
        setMessage(
          "No online drivers with enough available seats were found within 5 km of your pickup."
        );
      }
    } catch (error) {
      console.error("Nearby driver search error:", error);
      setNearbyDrivers([]);
      setMessage(error.message || "Unable to find nearby drivers.");
    } finally {
      setSearchingDrivers(false);
    }
  };

  const handleSelectVehicle = async (vehicle) => {
    if (
      isSubmitting ||
      checkingActiveRequest ||
      activeRequestCheckFailed
    ) {
      return;
    }

    if (activeRequest) {
      setMessage(
        "You already have a previous ride request that is still active. Cancel that request before booking another ride."
      );
      return;
    }

    const passengerCount = Number(passengers);
    const availableSeats = Number(vehicle.availableSeats);

    if (!user?.shareway_id) {
      setMessage("Passenger account information is missing. Please log in again.");
      return;
    }

    if (
      !Number.isFinite(availableSeats) ||
      availableSeats < passengerCount
    ) {
      setMessage("This driver does not have enough available seats.");
      return;
    }

    setIsSubmitting(true);
    setSelectedVehicleId(String(vehicle.id));
    setMessage("Submitting your ride request...");

    const requestData = {
      passenger_id: user.shareway_id,
      pickup: pickup.trim(),
      destination: destination.trim(),
      passenger_count: passengerCount,

      // This identifies the selected driver.
      selected_driver_id: vehicle.driver_id || vehicle.id,

      selected_vehicle: {
        id: String(vehicle.driver_id || vehicle.id),
        name: vehicle.vehicle_type || vehicle.name,
        driver: vehicle.driver || null,
        vehicle_number: vehicle.vehicle_number || null,
        fare: null,
        arrival: null,
        available_seats: availableSeats
      }
    };

    selectRide(
      {
        ...vehicle,
        id: String(vehicle.driver_id || vehicle.id)
      },
      {
        from: pickup.trim(),
        to: destination.trim(),
        passengers: passengerCount
      }
    );

    try {
      const response = await createPassengerRequest(requestData);

      if (!response?.request) {
        throw new Error(
          "The server did not return the created ride request. Please check My Ride Requests."
        );
      }

      setActiveRequest(normalizePassengerRequest(response.request));
      setIsNewlyCreatedRequest(true);
      setActiveRequestCheckFailed(false);
      setSearched(false);
      setMessage("");
    } catch (error) {
      console.error("Passenger request error:", error);

      setSelectedVehicleId(null);
      setMessage(
        error.message ||
        "Unable to submit your ride request. Please try again."
      );

      try {
        const request = await getActivePassengerRequest(user.shareway_id);

        setActiveRequest(normalizePassengerRequest(request));
        setIsNewlyCreatedRequest(false);
        setActiveRequestCheckFailed(false);
      } catch (refreshError) {
        console.error("Unable to refresh request:", refreshError);
        setActiveRequestCheckFailed(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!user?.shareway_id || cancellingRequest) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this previous ride request?"
    );

    if (!confirmed) return;

    setCancellingRequest(true);
    setMessage("");

    try {
      await cancelPassengerRequest(user.shareway_id);

      setActiveRequest(null);
      setIsNewlyCreatedRequest(false);
      setSelectedVehicleId(null);
      setSearched(false);
      setNearbyDrivers([]);
      setActiveRequestCheckFailed(false);

      setMessage(
        "Your previous ride request has been cancelled. You can now book a new ride."
      );
    } catch (error) {
      console.error("Cancel request error:", error);

      setMessage(
        error.message || "Unable to cancel your ride request."
      );
    } finally {
      setCancellingRequest(false);
    }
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

      {checkingActiveRequest && (
        <div className="passenger-page-card">
          <p className="passenger-notice">
            <LoaderCircle
              size={17}
              className="location-loader"
              style={{ verticalAlign: "middle", marginRight: "8px" }}
            />
            Checking your previous ride requests...
          </p>
        </div>
      )}

      {activeRequestCheckFailed && !checkingActiveRequest && (
        <div className="passenger-page-card">
          <p className="passenger-notice">{message}</p>

          <button
            type="button"
            className="passenger-page-button"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      )}

      {activeRequest &&
        isNewlyCreatedRequest &&
        !checkingActiveRequest &&
        !activeRequestCheckFailed && (
          <div className="passenger-page-card">
            <span className="passenger-section-kicker">
              REQUEST SUBMITTED
            </span>

            <h2>Your ride request has been submitted!</h2>

            <p>
              Your request is now saved. You can check its status in My Ride Requests.
            </p>

            <p>
              <strong>Pickup:</strong> {activeRequest.pickup || "Not available"}
            </p>

            <p>
              <strong>Destination:</strong> {activeRequest.destination || "Not available"}
            </p>

            <p>
              <strong>Passengers:</strong> {activeRequest.passenger_count || 1}
            </p>

            <p>
              <strong>Status:</strong> {activeRequest.status || "Pending"}
            </p>

            {onViewRequests && (
              <button
                type="button"
                className="passenger-page-button"
                onClick={onViewRequests}
              >
                View My Ride Requests →
              </button>
            )}
          </div>
        )}

      {activeRequest &&
        !isNewlyCreatedRequest &&
        !checkingActiveRequest &&
        !activeRequestCheckFailed && (
          <div className="passenger-page-card active-ride-request-card">
            <span className="passenger-section-kicker">
              PREVIOUS ACTIVE REQUEST
            </span>

            <h2>You already have a ride request.</h2>

            <p>
              <strong>Pickup:</strong> {activeRequest.pickup || "Not available"}
            </p>

            <p>
              <strong>Destination:</strong> {activeRequest.destination || "Not available"}
            </p>

            <p>
              <strong>Passengers:</strong> {activeRequest.passenger_count || 1}
            </p>

            <p>
              <strong>Status:</strong> {activeRequest.status || "Pending"}
            </p>

            {activeRequest.status === "accepted" ? (
              <p>
                A driver has accepted this previous request. View its details
                in My Ride Requests.
              </p>
            ) : (
              <p>
                Your previous request is still pending. Cancel this request
                before creating a new one.
              </p>
            )}

            <div className="active-request-actions">
              <button
                type="button"
                className="cancel-request-button"
                onClick={handleCancelRequest}
                disabled={cancellingRequest}
              >
                {cancellingRequest ? (
                  <>
                    <LoaderCircle size={16} className="location-loader" />
                    Cancelling previous request...
                  </>
                ) : (
                  <>
                    <XCircle size={17} />
                    Cancel Previous Request
                  </>
                )}
              </button>

              {onViewRequests && (
                <button
                  type="button"
                  className="view-requests-button"
                  onClick={onViewRequests}
                >
                  View My Ride Requests →
                </button>
              )}
            </div>
          </div>
        )}

      {!activeRequest &&
        !checkingActiveRequest &&
        !activeRequestCheckFailed && (
          <div className="passenger-page-card">
            <form onSubmit={handleSearch}>
              <div className="passenger-page-form-grid">
                <LocationAutocomplete
                  label="Pickup location"
                  value={pickup}
                  onChange={handlePickupChange}
                  onSelectLocation={handlePickupLocationSelect}
                  onSelectSavedPlace={handleSavedPlaceSelect}
                  savedPlaces={savedPlaces}
                  onOpen={refreshSavedPlaces}
                  placeholder="Enter pickup location"
                  onUseCurrentLocation={detectCurrentLocation}
                  locationLoading={locationLoading}
                  locationError={locationError}
                />

                <LocationAutocomplete
                  label="Destination"
                  value={destination}
                  onChange={handleDestinationChange}
                  placeholder="Search destinations in Vadodara"
                  vadodaraOnly={true}
                />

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
                disabled={isSubmitting || searchingDrivers}
              >
                {searchingDrivers
                  ? "Finding nearby drivers..."
                  : "Search matching rides →"}
              </button>

              {message && (
                <p className="passenger-notice">{message}</p>
              )}
            </form>
          </div>
        )}

      {!activeRequest &&
        !checkingActiveRequest &&
        !activeRequestCheckFailed &&
        searched && (
          <>
            <div className="passenger-page-heading find-ride-results-heading">
              <span className="passenger-section-kicker">
                LIVE RIDE DISCOVERY
              </span>

              <h2>Explore nearby drivers</h2>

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
                vehicles={nearbyDrivers}
                selectedVehicleId={selectedVehicleId}
                passengers={Number(passengers)}
                onSelectVehicle={handleSelectVehicle}
                onViewAll={onViewRequests}
                loading={searchingDrivers}
                searched={searched}
              />
            </div>

            {selectedVehicle && (
              <div className="find-ride-selection-message">
                <strong>
                  {selectedVehicle.name} selected
                </strong>

                <p>
                  Driver: {selectedVehicle.driver || "Not assigned"} ·
                  Vehicle: {selectedVehicle.vehicle_number || "Not available"}
                </p>

                <span>
                  Available seats: {selectedVehicle.availableSeats}
                </span>
              </div>
            )}

            {message && (
              <p className="passenger-notice">{message}</p>
            )}
          </>
        )}

      {!activeRequest &&
        !checkingActiveRequest &&
        !activeRequestCheckFailed &&
        message &&
        !searched && (
          <p className="passenger-notice">{message}</p>
        )}
    </div>
  );
}

export default FindRide;

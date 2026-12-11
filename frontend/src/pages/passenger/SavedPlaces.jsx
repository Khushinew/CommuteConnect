
import { useEffect, useState } from "react";
import {
  Home,
  GraduationCap,
  MapPin,
  Trash2,
  Plus,
  Bookmark,
  LoaderCircle,
  LocateFixed
} from "lucide-react";

import "./PassengerPages.css";

const SAVED_PLACES_KEY = "shareway_saved_places";

const defaultPlaces = [
  {
    id: 1,
    name: "Home",
    address: "Akota, Vadodara"
  },
  {
    id: 2,
    name: "College",
    address: "Fatehgunj, Vadodara"
  }
];

function notifySavedPlacesUpdated() {
  window.dispatchEvent(
    new Event("shareway-saved-places-updated")
  );
}

function getSavedPlaces() {
  try {
    const saved = localStorage.getItem(SAVED_PLACES_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : defaultPlaces;
    }

    localStorage.setItem(
      SAVED_PLACES_KEY,
      JSON.stringify(defaultPlaces)
    );

    return defaultPlaces;
  } catch (error) {
    console.error("Unable to load saved places:", error);
    return defaultPlaces;
  }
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

function getPlaceIcon(placeName) {
  const value = String(placeName || "").toLowerCase();

  if (value.includes("home")) {
    return <Home size={22} />;
  }

  if (
    value.includes("college") ||
    value.includes("school") ||
    value.includes("university")
  ) {
    return <GraduationCap size={22} />;
  }

  return <MapPin size={22} />;
}

function SavedPlaces() {
  const [places, setPlaces] = useState(getSavedPlaces);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");

  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);

  const [selectedLocation, setSelectedLocation] = useState(null);

  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [currentLocationError, setCurrentLocationError] = useState("");

  useEffect(() => {
    const refreshPlaces = () => {
      setPlaces(getSavedPlaces());
    };

    window.addEventListener("storage", refreshPlaces);
    window.addEventListener("shareway-saved-places-updated", refreshPlaces);

    return () => {
      window.removeEventListener("storage", refreshPlaces);
      window.removeEventListener("shareway-saved-places-updated", refreshPlaces);
    };
  }, []);

  useEffect(() => {
    const searchText = address.trim();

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
        url.searchParams.set("limit", "10");
        url.searchParams.set("lat", "22.3072");
        url.searchParams.set("lon", "73.1812");
        url.searchParams.set("lang", "en");
        url.searchParams.set("zoom", "11");
        url.searchParams.set("location_bias_scale", "0.2");
        url.searchParams.set("dedupe", "1");

        const response = await fetch(url.toString(), {
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error("Unable to search locations.");
        }

        const data = await response.json();

        const results = (data.features || [])
          .map(formatLocation)
          .filter(
            (place) =>
              place.label &&
              place.coordinates &&
              place.coordinates.length >= 2
          );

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
  }, [address, showSuggestions]);

  const handleSelectLocation = (place) => {
    const longitude = Number(place.coordinates[0]);
    const latitude = Number(place.coordinates[1]);

    setAddress(place.label);

    setSelectedLocation({
      name: place.name,
      address: place.label,
      latitude,
      longitude,
      coordinates: [longitude, latitude]
    });

    setLocationError("");
    setCurrentLocationError("");
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      setCurrentLocationError(
        "Location detection is not supported by your browser."
      );
      return;
    }

    setLocationLoading(true);
    setCurrentLocationError("");
    setLocationError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        try {
          const response = await fetch(
            `https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}`
          );

          if (!response.ok) {
            throw new Error("Unable to fetch your address.");
          }

          const data = await response.json();
          const properties = data.features?.[0]?.properties;

          const addressParts = properties
            ? [
                properties.name,
                properties.street,
                properties.locality,
                properties.district,
                properties.city,
                properties.state,
                properties.country
              ].filter(Boolean)
            : [];

          const readableAddress =
            [...new Set(addressParts)].join(", ") ||
            `${latitude}, ${longitude}`;

          setAddress(readableAddress);

          setSelectedLocation({
            name: properties?.name || "Current Location",
            address: readableAddress,
            latitude,
            longitude,
            coordinates: [longitude, latitude]
          });

          setSuggestions([]);
          setShowSuggestions(false);
        } catch (error) {
          console.error("Reverse geocoding error:", error);

          const gpsAddress = `${latitude}, ${longitude}`;

          setAddress(gpsAddress);

          setSelectedLocation({
            name: "Current Location",
            address: gpsAddress,
            latitude,
            longitude,
            coordinates: [longitude, latitude]
          });

          setCurrentLocationError(
            "Address could not be found. GPS coordinates have been added instead."
          );
        } finally {
          setLocationLoading(false);
        }
      },
      (error) => {
        setLocationLoading(false);

        if (error.code === 1) {
          setCurrentLocationError(
            "Location permission denied. Allow location access in your browser settings."
          );
        } else if (error.code === 2) {
          setCurrentLocationError(
            "Your current location could not be detected. Please try again."
          );
        } else {
          setCurrentLocationError(
            "Location request timed out. Please try again."
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 30000
      }
    );
  };

  const addPlace = (event) => {
    event.preventDefault();

    if (!name.trim() || !address.trim()) {
      return;
    }

    if (!selectedLocation) {
      setLocationError(
        "Please select a location from the suggestions or use your current location."
      );
      return;
    }

    const newPlace = {
      id: Date.now(),
      name: name.trim(),
      address: selectedLocation.address,
      latitude: selectedLocation.latitude,
      longitude: selectedLocation.longitude,
      coordinates: selectedLocation.coordinates
    };

    const updatedPlaces = [...places, newPlace];

    try {
      localStorage.setItem(
        SAVED_PLACES_KEY,
        JSON.stringify(updatedPlaces)
      );

      setPlaces(updatedPlaces);
      notifySavedPlacesUpdated();

      setName("");
      setAddress("");
      setSelectedLocation(null);
      setLocationError("");
      setCurrentLocationError("");
      setSuggestions([]);
      setShowSuggestions(false);
    } catch (error) {
      console.error("Unable to save place:", error);

      setLocationError(
        "Unable to save this place. Please try again."
      );
    }
  };

  const deletePlace = (id) => {
    const updatedPlaces = places.filter(
      (place) => place.id !== id
    );

    try {
      localStorage.setItem(
        SAVED_PLACES_KEY,
        JSON.stringify(updatedPlaces)
      );

      setPlaces(updatedPlaces);
      notifySavedPlacesUpdated();
    } catch (error) {
      console.error("Unable to remove place:", error);
    }
  };

  return (
    <div className="passenger-page-content saved-places-page">

      <div className="passenger-page-heading">
        <span className="passenger-section-kicker">
          YOUR PICKUP SHORTCUTS
        </span>

        <h1>Saved pickup places.</h1>

        <p>
          Save your preferred pickup locations for quick selection
          whenever you book a ride.
        </p>
      </div>

      <div className="passenger-page-card saved-place-form-card">

        <div className="saved-place-form-heading">
          <div className="saved-place-heading-icon">
            <Bookmark size={21} />
          </div>

          <div>
            <h2>Add a pickup place</h2>
            <p>
              Search and select a location to save its coordinates.
            </p>
          </div>
        </div>

        <form onSubmit={addPlace}>

          <div className="passenger-page-form-grid">

            <div>
              <label>Place name</label>

              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Example: Home"
                required
              />
            </div>

            <div className="pickup-suggestion-wrapper location-autocomplete">

              <label>Pickup location</label>

              <input
                type="text"
                value={address}
                onFocus={() => setShowSuggestions(true)}
                onChange={(event) => {
                  setAddress(event.target.value);
                  setSelectedLocation(null);
                  setLocationError("");
                  setCurrentLocationError("");
                  setShowSuggestions(true);
                }}
                onBlur={() => {
                  setTimeout(() => {
                    setShowSuggestions(false);
                  }, 180);
                }}
                placeholder="Search an area, landmark or address"
                autoComplete="off"
                required
              />

              <button
                type="button"
                onClick={detectCurrentLocation}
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
                  <LoaderCircle
                    size={17}
                    className="location-loader"
                  />
                ) : (
                  <LocateFixed size={17} />
                )}

                {locationLoading
                  ? "Detecting your location..."
                  : "Use my current location"}
              </button>

              {currentLocationError && (
                <p style={{
                  color: "#d9534f",
                  fontSize: "12px",
                  margin: "4px 0"
                }}>
                  {currentLocationError}
                </p>
              )}

              {showSuggestions && (
                <div className="pickup-suggestions location-suggestions">

                  <div className="pickup-suggestions-heading">
                    SEARCH LOCATIONS
                  </div>

                  {loading && (
                    <div className="location-search-status">
                      <LoaderCircle
                        size={16}
                        className="location-loader"
                      />
                      Searching locations...
                    </div>
                  )}

                  {!loading &&
                    suggestions.map((place, index) => (
                      <button
                        type="button"
                        className="pickup-suggestion-item"
                        key={`${place.label}-${index}`}
                        onMouseDown={(event) =>
                          event.preventDefault()
                        }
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

                  {!loading &&
                    address.trim().length >= 2 &&
                    suggestions.length === 0 && (
                      <p className="pickup-no-suggestions">
                        No matching locations found. Try another spelling.
                      </p>
                    )}

                  {address.trim().length < 2 && (
                    <p className="pickup-no-suggestions">
                      Type at least 2 characters to search locations.
                    </p>
                  )}

                </div>
              )}

              {selectedLocation && (
                <p style={{
                  color: "#24865b",
                  fontSize: "12px",
                  marginTop: "7px"
                }}>
                  <MapPin
                    size={13}
                    style={{ verticalAlign: "middle" }}
                  />
                  {" "}Location selected with coordinates.
                </p>
              )}

              {locationError && (
                <p style={{
                  color: "#d9534f",
                  fontSize: "12px",
                  marginTop: "7px"
                }}>
                  {locationError}
                </p>
              )}

            </div>

          </div>

          <p className="passenger-page-note">
            Select a location from the dropdown or use your current
            location to save its latitude and longitude.
          </p>

          <button
            className="passenger-page-button saved-place-add-button"
            type="submit"
          >
            <Plus size={18} />
            Save pickup place
          </button>

        </form>
      </div>

      <div className="saved-places-list-heading">

        <div>
          <span className="passenger-section-kicker">
            READY FOR YOUR NEXT RIDE
          </span>

          <h2>Your saved pickup locations</h2>
        </div>

        <span className="saved-place-count">
          {places.length} {places.length === 1 ? "Place" : "Places"}
        </span>

      </div>

      <div className="passenger-saved-list">

        {places.map((place) => (
          <div className="passenger-saved-card" key={place.id}>

            <div className="passenger-saved-icon">
              {getPlaceIcon(place.name)}
            </div>

            <div className="saved-place-details">
              <h3>{place.name}</h3>
              <p>{place.address}</p>

              {place.latitude != null &&
                place.longitude != null && (
                  <p style={{
                    fontSize: "11px",
                    marginTop: "5px"
                  }}>
                    Coordinates: {Number(place.latitude).toFixed(6)},{" "}
                    {Number(place.longitude).toFixed(6)}
                  </p>
                )}
            </div>

            <button
              type="button"
              className="saved-place-remove-button"
              onClick={() => deletePlace(place.id)}
              aria-label={`Remove ${place.name}`}
            >
              <Trash2 size={16} />
              <span>Remove</span>
            </button>

          </div>
        ))}

        {places.length === 0 && (
          <div className="passenger-page-card saved-place-empty">

            <div className="saved-place-empty-icon">
              <MapPin size={30} />
            </div>

            <h3>No pickup places saved yet</h3>

            <p>
              Save your preferred pickup locations here.
              They will appear as suggestions when you enter
              your pickup location in Find Ride.
            </p>

          </div>
        )}

      </div>

    </div>
  );
}

export default SavedPlaces;

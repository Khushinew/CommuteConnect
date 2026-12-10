
import { useState } from "react";
import {
  Home,
  GraduationCap,
  MapPin,
  Trash2,
  Plus,
  Bookmark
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

function SavedPlaces() {
  const [places, setPlaces] = useState(getSavedPlaces);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");

  const addPlace = (event) => {
    event.preventDefault();

    if (!name.trim() || !address.trim()) return;

    const newPlace = {
      id: Date.now(),
      name: name.trim(),
      address: address.trim()
    };

    const updatedPlaces = [...places, newPlace];

    setPlaces(updatedPlaces);
    localStorage.setItem(
      SAVED_PLACES_KEY,
      JSON.stringify(updatedPlaces)
    );

    setName("");
    setAddress("");
  };

  const deletePlace = (id) => {
    const updatedPlaces = places.filter(
      (place) => place.id !== id
    );

    setPlaces(updatedPlaces);
    localStorage.setItem(
      SAVED_PLACES_KEY,
      JSON.stringify(updatedPlaces)
    );
  };

  const getPlaceIcon = (placeName) => {
    const value = placeName.toLowerCase();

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
              Add a location to use as your pickup point in Find Ride.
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

            <div>
              <label>Pickup location</label>

              <input
                type="text"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Enter pickup location"
                required
              />
            </div>
          </div>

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

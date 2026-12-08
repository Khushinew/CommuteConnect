
import { useState } from "react";
import "./PassengerPages.css";

function SavedPlaces() {
  const [places, setPlaces] = useState([
    { id: 1, name: "Home", address: "Akota, Vadodara", icon: "⌂" },
    { id: 2, name: "College", address: "Fatehgunj, Vadodara", icon: "▤" },
  ]);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");

  const addPlace = (e) => {
    e.preventDefault();

    if (!name.trim() || !address.trim()) return;

    setPlaces((previous) => [
      ...previous,
      {
        id: Date.now(),
        name: name.trim(),
        address: address.trim(),
        icon: "⌖",
      },
    ]);

    setName("");
    setAddress("");
  };

  const deletePlace = (id) => {
    setPlaces((previous) => previous.filter((place) => place.id !== id));
  };

  return (
    <div className="passenger-page-content">
      <div className="passenger-page-heading">
        <span className="passenger-section-kicker">YOUR FAVOURITE LOCATIONS</span>
        <h1>Saved places.</h1>
        <p>Keep your frequently visited locations close.</p>
      </div>

      <div className="passenger-page-card">
        <h2>Add a new place</h2>

        <form onSubmit={addPlace}>
          <div className="passenger-page-form-grid">
            <div>
              <label>Place name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Example: Home"
                required
              />
            </div>

            <div>
              <label>Location</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter your location"
                required
              />
            </div>
          </div>

          <button className="passenger-page-button" type="submit">
            + Save place
          </button>
        </form>
      </div>

      <div className="passenger-saved-list">
        {places.map((place) => (
          <div className="passenger-saved-card" key={place.id}>
            <div className="passenger-saved-icon">{place.icon}</div>

            <div>
              <h3>{place.name}</h3>
              <p>{place.address}</p>
            </div>

            <button onClick={() => deletePlace(place.id)}>
              Remove
            </button>
          </div>
        ))}

        {places.length === 0 && (
          <div className="passenger-page-card">
            <h3>No saved places yet</h3>
            <p>Add your favourite locations to see them here.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default SavedPlaces;

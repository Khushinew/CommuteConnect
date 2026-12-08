
import { useState } from "react";
import "./PassengerPages.css";
import ShareWayMap from "../../components/ShareWayMap";

function FindRide() {
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [passengers, setPassengers] = useState("1");
  const [searched, setSearched] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();

    if (!pickup.trim() || !destination.trim()) {
      alert("Please enter both locations.");
      return;
    }

    if (
      pickup.trim().toLowerCase() ===
      destination.trim().toLowerCase()
    ) {
      alert("Pickup and destination cannot be the same.");
      return;
    }

    setSearched(true);
  };

  return (
    <div className="passenger-page-content">
      <div className="passenger-page-heading">
        <span className="passenger-section-kicker">
          YOUR NEXT JOURNEY
        </span>
        <h1>Find your perfect ride.</h1>
        <p>Enter your route and explore shared ride options.</p>
      </div>

      <div className="passenger-page-card">
        <form onSubmit={handleSearch}>
          <div className="passenger-page-form-grid">
            <div>
              <label>Pickup location</label>
              <input
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                placeholder="Enter pickup location"
                required
              />
            </div>

            <div>
              <label>Destination</label>
              <input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Enter destination"
                required
              />
            </div>

            <div>
              <label>Passengers</label>
              <select
                value={passengers}
                onChange={(e) => setPassengers(e.target.value)}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "Person" : "People"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            className="passenger-page-button"
            type="submit"
          >
            Search matching rides →
          </button>
        </form>
      </div>

      {searched && (
        <>
          <div className="passenger-page-heading">
            <span className="passenger-section-kicker">
              RIDE DISCOVERY
            </span>
            <h2>Available ride options</h2>
            <p>
              {pickup} → {destination}
            </p>
          </div>

          <div className="passenger-demo-ride">
            <div className="passenger-demo-icon">🚕</div>

            <div className="passenger-demo-details">
              <h3>Shared ride option</h3>
              <p>Demo driver · 2 seats available</p>
              <span>
                Route compatibility pending backend integration
              </span>
            </div>

            <strong>Demo</strong>
          </div>

          <div className="passenger-map-frame passenger-page-map">
            <ShareWayMap role="passenger" />
          </div>

          <p className="passenger-page-note">
            This is a frontend demonstration. Actual matching
            rides and route-based fares will be provided after
            backend integration.
          </p>
        </>
      )}
    </div>
  );
}

export default FindRide;

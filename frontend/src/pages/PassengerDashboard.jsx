
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import ShareWayMap from "../components/ShareWayMap";

import FindRide from "./passenger/FindRide";
import MyJourneys from "./passenger/MyJourneys";
import SavedPlaces from "./passenger/SavedPlaces";
import Settings from "./passenger/Settings";

import "./PassengerDashboard.css";

function PassengerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [userName, setUserName] = useState(
    location.state?.user?.full_name || "Passenger"
  );

  const [activeMenu, setActiveMenu] = useState("Overview");
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [passengers, setPassengers] = useState("1");
  const [showMap, setShowMap] = useState(false);
  const [notice, setNotice] = useState("");

  const menuItems = [
    { icon: "⌂", name: "Overview" },
    { icon: "⌖", name: "Find a Ride" },
    { icon: "◷", name: "My Journeys" },
    { icon: "♡", name: "Saved Places" },
    { icon: "⚙", name: "Settings" },
  ];

  const handleSearch = (event) => {
    event.preventDefault();

    if (!pickup.trim() || !destination.trim()) {
      setNotice("Please enter both pickup and destination.");
      setShowMap(false);
      return;
    }

    if (pickup.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setNotice("Pickup and destination cannot be the same.");
      setShowMap(false);
      return;
    }

    setNotice(
      "Your journey details have been submitted. Explore your journey map below."
    );

    setShowMap(true);

    setTimeout(() => {
      document.getElementById("passenger-map-section")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 150);
  };

  const handleMenuClick = (menuName) => {
    setActiveMenu(menuName);
    setNotice("");
    setShowMap(false);
  };

  const renderPage = () => {
    switch (activeMenu) {
      case "Find a Ride":
        return <FindRide />;

      case "My Journeys":
        return <MyJourneys />;

      case "Saved Places":
        return <SavedPlaces />;

      case "Settings":
        return (
          <Settings
            fullName={userName}
            onNameChange={setUserName}
          />
        );

      case "Overview":
      default:
        return (
          <>
            <section className="passenger-welcome">
              <div className="passenger-welcome-content">
                <span className="passenger-eyebrow">
                  YOUR CITY. YOUR JOURNEY.
                </span>

                <h2>Welcome back, {userName}!</h2>

                <h1>
                  Every journey is
                  <br />
                  better <span>together.</span>
                </h1>

                <p>
                  Find a ride, share your route and make your
                  everyday commute smarter.
                </p>

                <button
                  className="passenger-primary-button"
                  onClick={() => {
                    document
                      .getElementById("passenger-search")
                      ?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                  }}
                >
                  Plan your journey <span>→</span>
                </button>
              </div>

              <div className="passenger-welcome-art">
                <div className="welcome-orbit orbit-one"></div>
                <div className="welcome-orbit orbit-two"></div>
                <div className="welcome-sun"></div>
                <div className="welcome-car">🚕</div>

                <div className="welcome-floating-card">
                  <span>✦</span>
                  Smarter shared journeys
                </div>
              </div>
            </section>

            <section className="passenger-stats">
              <div className="passenger-stat-card">
                <div className="stat-icon green">⌖</div>
                <div>
                  <p>Available rides</p>
                  <h2>12</h2>
                  <span>Nearby demo vehicles</span>
                </div>
              </div>

              <div className="passenger-stat-card">
                <div className="stat-icon orange">◷</div>
                <div>
                  <p>Upcoming journeys</p>
                  <h2>02</h2>
                  <span>Your planned trips</span>
                </div>
              </div>

              <div className="passenger-stat-card">
                <div className="stat-icon purple">♡</div>
                <div>
                  <p>Shared distance</p>
                  <h2>48 km</h2>
                  <span>Illustrative activity</span>
                </div>
              </div>
            </section>

            <section className="passenger-lower-grid">
              <div
                className="passenger-search-card"
                id="passenger-search"
              >
                <div className="passenger-section-heading compact">
                  <div>
                    <span className="passenger-section-kicker">
                      PLAN YOUR TRIP
                    </span>
                    <h2>Where are you going?</h2>
                  </div>

                  <span className="search-decoration">↗</span>
                </div>

                <form onSubmit={handleSearch}>
                  <label>Pickup location</label>

                  <div className="passenger-input-wrap">
                    <span className="pickup-dot"></span>

                    <input
                      type="text"
                      value={pickup}
                      onChange={(event) => {
                        setPickup(event.target.value);
                        setShowMap(false);
                        setNotice("");
                      }}
                      placeholder="Enter your pickup point"
                    />
                  </div>

                  <div className="passenger-route-connector"></div>

                  <label>Destination</label>

                  <div className="passenger-input-wrap">
                    <span className="destination-dot"></span>

                    <input
                      type="text"
                      value={destination}
                      onChange={(event) => {
                        setDestination(event.target.value);
                        setShowMap(false);
                        setNotice("");
                      }}
                      placeholder="Where do you want to go?"
                    />
                  </div>

                  <div className="passenger-form-row">
                    <div>
                      <label>Travel date</label>

                      <input
                        className="passenger-date-input"
                        type="date"
                        min={new Date().toISOString().split("T")[0]}
                        value={travelDate}
                        onChange={(event) =>
                          setTravelDate(event.target.value)
                        }
                      />
                    </div>

                    <div>
                      <label>Passengers</label>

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

                  <button
                    className="passenger-search-button"
                    type="submit"
                  >
                    Find matching rides <span>→</span>
                  </button>

                  {notice && (
                    <p className="passenger-notice">{notice}</p>
                  )}
                </form>
              </div>

              <div className="passenger-journey-card">
                <div className="passenger-section-heading compact">
                  <div>
                    <span className="passenger-section-kicker">
                      YOUR ACTIVITY
                    </span>
                    <h2>Journey preview</h2>
                  </div>

                  <span className="journey-icon">✦</span>
                </div>

                <div className="journey-preview">
                  <div className="journey-timeline">
                    <span className="timeline-start"></span>
                    <span className="timeline-line"></span>
                    <span className="timeline-end"></span>
                  </div>

                  <div className="journey-points">
                    <div>
                      <span>FROM</span>
                      <h4>{pickup || "Pickup location"}</h4>
                      <p>
                        {pickup
                          ? "Selected pickup point"
                          : "Waiting for your selection"}
                      </p>
                    </div>

                    <div>
                      <span>TO</span>
                      <h4>{destination || "Destination"}</h4>
                      <p>
                        {destination
                          ? "Selected destination"
                          : "Your destination will appear here"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="passenger-journey-details">
                  <div>
                    <span>TRAVEL DATE</span>
                    <strong>{travelDate || "Not selected"}</strong>
                  </div>

                  <div>
                    <span>PASSENGERS</span>
                    <strong>
                      {passengers} {passengers === "1" ? "Person" : "People"}
                    </strong>
                  </div>
                </div>

                <div className="passenger-tip">
                  <span>✧</span>
                  <div>
                    <strong>Travel smarter</strong>
                    <p>
                      Sharing a ride can make daily commuting
                      more convenient.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {showMap && (
              <section
                className="passenger-map-section passenger-map-reveal"
                id="passenger-map-section"
              >
                <div className="passenger-section-heading">
                  <div>
                    <span className="passenger-section-kicker">
                      YOUR JOURNEY VISUALIZED
                    </span>

                    <h2>Explore your journey map</h2>

                    <p>
                      Pickup: {pickup} · Destination: {destination}
                    </p>
                  </div>

                  <span className="passenger-map-badge">
                    <span></span>
                    Map preview
                  </span>
                </div>

                <div className="passenger-map-frame">
                  <ShareWayMap role="passenger" />
                </div>

                <div className="passenger-map-footer">
                  <span>⌖ Your selected journey</span>
                  <span>Interactive map preview</span>
                </div>
              </section>
            )}

            <footer className="passenger-footer">
              <span>© 2026 ShareWay</span>
              <span>Connecting journeys, creating possibilities.</span>
            </footer>
          </>
        );
    }
  };

  return (
    <div className="passenger-dashboard">
      <aside className="passenger-sidebar">
        <div className="passenger-brand">
          <div className="passenger-brand-icon">S</div>
          <span>
            Share<span>Way</span>
          </span>
        </div>

        <div className="passenger-profile">
          <div className="passenger-avatar">
            {userName.charAt(0).toUpperCase()}
          </div>

          <div>
            <h3>{userName}</h3>
            <p>Journey explorer</p>
          </div>
        </div>

        <p className="passenger-menu-label">MENU</p>

        <nav className="passenger-navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={
                activeMenu === item.name
                  ? "passenger-nav-item active"
                  : "passenger-nav-item"
              }
              onClick={() => handleMenuClick(item.name)}
            >
              <span className="passenger-nav-icon">{item.icon}</span>
              {item.name}

              {item.name === "Find a Ride" && (
                <span className="passenger-nav-arrow">›</span>
              )}
            </button>
          ))}
        </nav>

        <div className="passenger-sidebar-bottom">
          <div className="passenger-help-card">
            <div className="help-icon">✦</div>
            <h4>Need a hand?</h4>
            <p>We're here to make every journey easier.</p>

            <button
              onClick={() =>
                setNotice("Support information will be available soon.")
              }
            >
              Get help →
            </button>
          </div>

          <button
            className="passenger-logout"
            onClick={() => navigate("/login")}
          >
            <span>↪</span> Log out
          </button>
        </div>
      </aside>

      <main className="passenger-main">
        <header className="passenger-topbar">
          <div>
            <p className="passenger-breadcrumb">
              ShareWay / {activeMenu}
            </p>
            <h2>{activeMenu}</h2>
          </div>

          <div className="passenger-top-actions">
            <button
              className="passenger-icon-button"
              aria-label="Notifications"
              onClick={() =>
                setNotice("You have no new notifications.")
              }
            >
              ♧
              <span></span>
            </button>

            <div className="passenger-top-profile">
              <div className="passenger-avatar small">
                {userName.charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>{userName}</strong>
                <p>My account</p>
              </div>
            </div>
          </div>
        </header>

        <div className="passenger-page-wrapper">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}

export default PassengerDashboard;

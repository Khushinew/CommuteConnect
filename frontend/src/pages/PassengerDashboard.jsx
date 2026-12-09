
import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import ShareWayMap from "../components/ShareWayMap";

import FindRide from "./passenger/FindRide";
import MyJourneys from "./passenger/MyJourneys";
import SavedPlaces from "./passenger/SavedPlaces";
import Settings from "./passenger/Settings";
import MyRideRequests from "./passenger/MyRideRequests";

import "./PassengerDashboard.css";


function PassengerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  // Get registered passenger information from Login
  const user = location.state?.user || {};

  // Prepare passenger profile
  const getUserProfile = (userData = {}) => ({
    ...userData,

    full_name:
      userData.full_name ||
      userData.fullName ||
      userData.name ||
      userData.username ||
      "",

    email: userData.email || "",

    mobile:
      userData.mobile ||
      userData.phone ||
      userData.phone_number ||
      userData.mobile_number ||
      ""
  });

  const [profile, setProfile] = useState(() =>
    getUserProfile(user)
  );

  // Update profile if user information becomes available
  useEffect(() => {
    if (location.state?.user) {
      setProfile(getUserProfile(location.state.user));
    }
  }, [location.state]);

  const userName = profile.full_name || "Passenger";

  const [activeMenu, setActiveMenu] = useState("Overview");
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [passengers, setPassengers] = useState("1");
  const [showMap, setShowMap] = useState(false);
  const [notice, setNotice] = useState("");
  const [notificationOpen, setNotificationOpen] = useState(false);


  // Sidebar menu items
  const menuItems = [
    { icon: "🏠", name: "Overview" },
    { icon: "🔍", name: "Find a Ride" },
    { icon: "📋", name: "My Ride Requests" },
    { icon: "🚗", name: "My Journeys" },
    { icon: "📍", name: "Saved Places" },
    { icon: "⚙️", name: "Settings" }
  ];


  // Search route
  const handleSearch = (event) => {
    event.preventDefault();

    if (!pickup.trim() || !destination.trim()) {
      setNotice("Please enter both your pickup and destination.");
      setShowMap(false);
      return;
    }

    if (
      pickup.trim().toLowerCase() ===
      destination.trim().toLowerCase()
    ) {
      setNotice("Pickup and destination cannot be the same.");
      setShowMap(false);
      return;
    }

    setNotice("Your route is ready to explore.");
    setShowMap(true);
  };


  // Sidebar navigation
  const handleMenuClick = (menuName) => {
    setActiveMenu(menuName);
    setNotice("");
    setShowMap(false);
    setNotificationOpen(false);
  };


  const handleViewRequests = () => {
    handleMenuClick("My Ride Requests");
  };


  // Scroll to route planner
  const scrollToPlanner = () => {
    document.getElementById("passenger-planner")?.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  };


  // Render dashboard pages
  const renderPage = () => {
    switch (activeMenu) {

      case "Find a Ride":
        return (
          <FindRide
            onViewRequests={handleViewRequests}
          />
        );


      case "My Ride Requests":
        return <MyRideRequests />;


      case "My Journeys":
        return <MyJourneys />;


      case "Saved Places":
        return <SavedPlaces />;


      case "Settings":
        return (
          <Settings
            user={profile}
            onProfileUpdate={setProfile}
          />
        );


      case "Overview":
      default:
        return (
          <>
            {/* WELCOME SECTION */}
            <section className="passenger-welcome">

              <div className="passenger-welcome-content">

                <span className="passenger-eyebrow">
                  YOUR CITY. YOUR JOURNEY.
                </span>

                <p className="passenger-welcome-small">
                  Welcome back, {userName}!
                </p>

                <h1>
                  Good journeys
                  <br />
                  happen <span>together.</span>
                </h1>

                <p className="passenger-welcome-description">
                  Discover people travelling in your direction.
                  Share your route and make every commute easier.
                </p>

                <button
                  className="passenger-primary-button"
                  onClick={scrollToPlanner}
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
                  Your next journey awaits
                </div>

                <div className="welcome-route-decoration">
                  <span></span>
                  <span></span>
                </div>

              </div>

            </section>


            {/* QUICK ACTIONS */}
            <section className="passenger-quick-actions">

              <button
                className="passenger-quick-card"
                onClick={() => handleMenuClick("Find a Ride")}
              >
                <span className="quick-card-icon green">⌖</span>

                <span className="quick-card-text">
                  <strong>Find a ride</strong>
                  <small>Explore matching journeys</small>
                </span>

                <span className="quick-card-arrow">↗</span>
              </button>


              <button
                className="passenger-quick-card"
                onClick={() => handleMenuClick("My Ride Requests")}
              >
                <span className="quick-card-icon orange">◷</span>

                <span className="quick-card-text">
                  <strong>My ride requests</strong>
                  <small>Check driver responses</small>
                </span>

                <span className="quick-card-arrow">↗</span>
              </button>


              <button
                className="passenger-quick-card"
                onClick={() => handleMenuClick("Saved Places")}
              >
                <span className="quick-card-icon purple">♡</span>

                <span className="quick-card-text">
                  <strong>Saved places</strong>
                  <small>Access favourite locations</small>
                </span>

                <span className="quick-card-arrow">↗</span>
              </button>

            </section>


            {/* OVERVIEW HEADING */}
            <section className="passenger-section-heading passenger-overview-heading">

              <div>
                <span className="passenger-section-kicker">
                  YOUR TRAVEL SPACE
                </span>

                <h2>Let's plan something.</h2>

                <p>
                  Everything you need for your next shared ride.
                </p>
              </div>

              <span className="passenger-heading-decoration">✧</span>

            </section>


            {/* ROUTE PLANNER AND JOURNEY PREVIEW */}
            <section className="passenger-lower-grid">

              <div
                className="passenger-search-card"
                id="passenger-planner"
              >

                <div className="passenger-section-heading compact">

                  <div>
                    <span className="passenger-section-kicker">
                      QUICK ROUTE PLANNER
                    </span>

                    <h2>Where are you going?</h2>

                    <p>Tell us your route to get started.</p>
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
                      required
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
                      required
                    />

                  </div>


                  <div className="passenger-form-row">

                    <div className="passenger-full-field">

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


                  <div className="passenger-booking-note">
                    <span>◷</span>

                    <p>
                      Booking date and time will be recorded
                      automatically when you book your ride.
                    </p>
                  </div>


                  <button
                    className="passenger-search-button"
                    type="submit"
                  >
                    Explore matching rides <span>→</span>
                  </button>


                  {notice && (
                    <p className="passenger-notice">
                      {notice}
                    </p>
                  )}

                </form>

              </div>


              {/* JOURNEY PREVIEW */}
              <div className="passenger-journey-card">

                <div className="passenger-section-heading compact">

                  <div>
                    <span className="passenger-section-kicker">
                      YOUR JOURNEY
                    </span>

                    <h2>Route preview</h2>

                    <p>A quick look at your selected route.</p>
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
                      <span>YOUR PICKUP</span>

                      <h4>{pickup || "Pickup location"}</h4>

                      <p>
                        {pickup
                          ? "Starting point selected"
                          : "Your starting point will appear here"}
                      </p>
                    </div>


                    <div>
                      <span>YOUR DESTINATION</span>

                      <h4>{destination || "Destination"}</h4>

                      <p>
                        {destination
                          ? "Destination selected"
                          : "Your destination will appear here"}
                      </p>
                    </div>

                  </div>

                </div>


                <div className="passenger-journey-details">

                  <div>
                    <span>PASSENGERS</span>

                    <strong>
                      {passengers} {passengers === "1" ? "Person" : "People"}
                    </strong>
                  </div>


                  <div>
                    <span>ROUTE STATUS</span>

                    <strong>
                      {showMap ? "Ready to explore" : "Not planned yet"}
                    </strong>
                  </div>

                </div>


                <div className="passenger-tip">

                  <span>✧</span>

                  <div>
                    <strong>A better way to commute</strong>

                    <p>
                      Find passengers and drivers travelling along
                      similar routes and share your journey.
                    </p>
                  </div>

                </div>

              </div>

            </section>


            {/* MAP SECTION */}
            {showMap && (
              <section className="passenger-map-section passenger-map-reveal">

                <div className="passenger-section-heading">

                  <div>
                    <span className="passenger-section-kicker">
                      YOUR ROUTE VISUALIZED
                    </span>

                    <h2>Explore your journey map</h2>

                    <p>
                      {pickup} → {destination}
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
                  <span>Map preview</span>
                </div>

              </section>
            )}


            {/* BOTTOM DASHBOARD CARDS */}
            <section className="passenger-bottom-grid">

              <div className="passenger-activity-card">

                <div className="passenger-section-heading compact">

                  <div>
                    <span className="passenger-section-kicker">
                      RIDE ACTIVITY
                    </span>

                    <h2>Stay on track.</h2>
                  </div>

                  <span className="activity-icon">◷</span>

                </div>


                <div className="passenger-empty-activity">

                  <div className="activity-empty-icon">⌖</div>

                  <div>
                    <strong>
                      Your ride activity will appear here.
                    </strong>

                    <p>
                      Once you send a ride request, you can follow
                      its status from My Ride Requests.
                    </p>
                  </div>

                </div>


                <button
                  className="passenger-text-button"
                  onClick={() => handleMenuClick("My Ride Requests")}
                >
                  View my ride requests →
                </button>

              </div>


              <div className="passenger-discover-card">

                <div className="discover-card-art">
                  <span className="discover-sparkle sparkle-one">✦</span>
                  <span className="discover-sparkle sparkle-two">✧</span>
                  <span className="discover-car">🚗</span>
                </div>


                <span className="passenger-section-kicker">
                  MAKE EVERY TRIP COUNT
                </span>

                <h2>Your next shared journey is waiting.</h2>

                <p>
                  Explore rides that match your route and travel
                  with people heading in your direction.
                </p>


                <button
                  className="passenger-discover-button"
                  onClick={() => handleMenuClick("Find a Ride")}
                >
                  Discover rides <span>→</span>
                </button>

              </div>

            </section>


            {/* FOOTER */}
            <footer className="passenger-footer">
              <span>© 2026 ShareWay</span>

              <span>
                Connecting journeys, creating possibilities.
              </span>
            </footer>

          </>
        );
    }
  };


  return (
    <div className="passenger-dashboard">

      {/* SIDEBAR */}
      <aside className="passenger-sidebar">

        <div className="passenger-brand">

          <div className="passenger-brand-icon">S</div>

          <span>
            Share<span>Way</span>
          </span>

        </div>


        {/* PASSENGER PROFILE */}
        <div className="passenger-profile">

          <div className="passenger-avatar">
            {userName.charAt(0).toUpperCase()}
          </div>

          <div>
            <h3>{userName}</h3>
            <p>Journey explorer</p>
          </div>

        </div>


        <p className="passenger-menu-label">
          YOUR SPACE
        </p>


        {/* NAVIGATION */}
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

              <span className="passenger-nav-icon">
                {item.icon}
              </span>

              {item.name}

              {item.name === "Find a Ride" && (
                <span className="passenger-nav-arrow">
                  ›
                </span>
              )}

            </button>

          ))}

        </nav>


        {/* SIDEBAR BOTTOM */}
        <div className="passenger-sidebar-bottom">

          <div className="passenger-help-card">

            <div className="help-icon">✦</div>

            <h4>Travel made easier</h4>

            <p>
              Find a shared ride and make your everyday commute
              more convenient.
            </p>

            <button
              onClick={() => handleMenuClick("Find a Ride")}
            >
              Find a ride →
            </button>

          </div>


          <button
            className="passenger-logout"
            onClick={() => navigate("/login", { replace: true })}
          >
            <span>↪</span> Log out
          </button>

        </div>

      </aside>


      {/* MAIN DASHBOARD */}
      <main className="passenger-main">

        {/* TOPBAR */}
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
                setNotificationOpen(!notificationOpen)
              }
            >
              ♧
              <span></span>
            </button>


            {notificationOpen && (
              <div className="passenger-notification-panel">

                <strong>Notifications</strong>

                <p>
                  Ride request updates and journey notifications
                  will appear here.
                </p>

                <span>No new notifications</span>

              </div>
            )}


            {/* TOP PROFILE */}
            <div className="passenger-top-profile">

              <div className="passenger-avatar small">
                {userName.charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>{userName}</strong>
                <p>Passenger account</p>
              </div>

            </div>

          </div>

        </header>


        {/* PAGE CONTENT */}
        <div className="passenger-page-wrapper">
          {renderPage()}
        </div>

      </main>

    </div>
  );
}

export default PassengerDashboard;

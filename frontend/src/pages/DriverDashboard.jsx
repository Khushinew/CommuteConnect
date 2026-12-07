
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import ShareWayMap from "../components/ShareWayMap";
import "./DriverDashboard.css";

function DriverDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const userName = location.state?.user?.full_name || "Driver";

  const [activeMenu, setActiveMenu] = useState("Overview");
  const [isOnline, setIsOnline] = useState(false);

  const [requests, setRequests] = useState([
    {
      id: 1,
      name: "Passenger A",
      pickup: "Alkapuri, Vadodara",
      destination: "Akota, Vadodara",
      distance: "2.4 km",
      seats: 2,
      fare: "₹48",
    },
    {
      id: 2,
      name: "Passenger B",
      pickup: "Fatehgunj, Vadodara",
      destination: "Sayajigunj, Vadodara",
      distance: "3.1 km",
      seats: 1,
      fare: "₹62",
    },
  ]);

  const [notice, setNotice] = useState("");

  const menuItems = [
    { icon: "⌂", name: "Overview" },
    { icon: "⌖", name: "Journey Map" },
    { icon: "♧", name: "Ride Requests" },
    { icon: "◷", name: "Trip History" },
    { icon: "⚙", name: "Vehicle Settings" },
  ];

  const handleRequest = (id, accepted) => {
    setRequests((previous) =>
      previous.filter((request) => request.id !== id)
    );

    setNotice(
      accepted
        ? "Demo request accepted. Backend ride confirmation will be connected next."
        : "Demo request dismissed."
    );
  };

  return (
    <div className="driver-dashboard">
      <aside className="driver-sidebar">
        <div className="driver-brand">
          <div className="driver-brand-icon">S</div>
          <span>Share<span>Way</span></span>
        </div>

        <div className="driver-profile">
          <div className="driver-avatar">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3>{userName}</h3>
            <p>Ride partner</p>
          </div>
        </div>

        <p className="driver-menu-label">WORKSPACE</p>

        <nav className="driver-navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={
                activeMenu === item.name
                  ? "driver-nav-item active"
                  : "driver-nav-item"
              }
              onClick={() => {
                setActiveMenu(item.name);
                setNotice("");
              }}
            >
              <span className="driver-nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="driver-sidebar-bottom">
          <div className="driver-support-card">
            <span>✦</span>
            <h4>Drive with confidence</h4>
            <p>Your journey matters. Stay connected with ShareWay.</p>
          </div>

          <button
            className="driver-logout"
            onClick={() => navigate("/login")}
          >
            ↪ Log out
          </button>
        </div>
      </aside>

      <main className="driver-main">
        <header className="driver-topbar">
          <div>
            <p className="driver-breadcrumb">ShareWay / {activeMenu}</p>
            <h2>{activeMenu}</h2>
          </div>

          <div className="driver-top-actions">
            <div className="driver-status-pill">
              <span className={isOnline ? "status-dot online" : "status-dot"}></span>
              {isOnline ? "You're online" : "You're offline"}
            </div>

            <button
              className="driver-notification"
              aria-label="Notifications"
              onClick={() => setNotice("You have no new notifications.")}
            >
              ♧
            </button>
          </div>
        </header>

        <section className="driver-welcome">
          <div className="driver-welcome-content">
            <span className="driver-eyebrow">YOUR ROAD. YOUR OPPORTUNITY.</span>

            <h2>Welcome back, {userName}!</h2>

            <h1>Make every<br />ride <span>count.</span></h1>

            <p>
              Connect with passengers travelling in your direction
              and make better use of every journey.
            </p>

            <button
              className={isOnline ? "driver-online-button active" : "driver-online-button"}
              onClick={() => {
                setIsOnline(!isOnline);
                setNotice(
                  !isOnline
                    ? "Demo online mode enabled. GPS and backend connection are not active yet."
                    : "Demo online mode disabled."
                );
              }}
            >
              <span className="online-button-dot"></span>
              {isOnline ? "Go Offline" : "Go Online"}
              <span>→</span>
            </button>
          </div>

          <div className="driver-welcome-art">
            <div className="driver-road"></div>
            <div className="driver-orbit"></div>
            <div className="driver-car">🚕</div>
            <div className="driver-art-card">
              <span>✦</span>
              Your next journey awaits
            </div>
          </div>
        </section>

        {notice && <div className="driver-notice">{notice}</div>}

        <section className="driver-stats">
          <div className="driver-stat-card">
            <div className="driver-stat-icon orange">₹</div>
            <div>
              <p>Today's earnings</p>
              <h2>₹850</h2>
              <span>Demo amount</span>
            </div>
          </div>

          <div className="driver-stat-card">
            <div className="driver-stat-icon green">⌖</div>
            <div>
              <p>Completed rides</p>
              <h2>08</h2>
              <span>Illustrative activity</span>
            </div>
          </div>

          <div className="driver-stat-card">
            <div className="driver-stat-icon purple">◷</div>
            <div>
              <p>Online hours</p>
              <h2>05.2</h2>
              <span>Demo activity</span>
            </div>
          </div>
        </section>

        <section className="driver-map-section">
          <div className="driver-section-heading">
            <div>
              <span className="driver-section-kicker">YOUR DRIVING AREA</span>
              <h2>Journey overview</h2>
              <p>Explore your area and nearby passenger pickup points.</p>
            </div>
            <span className="driver-map-badge">
              <span></span> Map preview
            </span>
          </div>

          <div className="driver-map-frame">
            <ShareWayMap role="driver" />
          </div>
        </section>

        <section className="driver-bottom-grid">
          <div className="driver-requests-card">
            <div className="driver-section-heading compact">
              <div>
                <span className="driver-section-kicker">NEARBY OPPORTUNITIES</span>
                <h2>Ride requests</h2>
              </div>
              <span className="driver-request-count">{requests.length} NEW</span>
            </div>

            {!isOnline ? (
              <div className="driver-empty-state">
                <div>🚕</div>
                <h3>Ready for your next ride?</h3>
                <p>Go online to view demo ride requests.</p>
                <button onClick={() => setIsOnline(true)}>
                  Go online →
                </button>
              </div>
            ) : requests.length === 0 ? (
              <div className="driver-empty-state">
                <div>✦</div>
                <h3>All caught up!</h3>
                <p>There are no demo requests remaining.</p>
              </div>
            ) : (
              <div className="driver-request-list">
                {requests.map((request) => (
                  <article className="driver-request-item" key={request.id}>
                    <div className="driver-request-top">
                      <div className="driver-request-avatar">
                        {request.name.charAt(0)}
                      </div>
                      <div>
                        <h3>{request.name}</h3>
                        <p>{request.seats} passenger(s) · {request.distance}</p>
                      </div>
                      <strong>{request.fare}</strong>
                    </div>

                    <div className="driver-request-route">
                      <div>
                        <span className="request-pickup-dot"></span>
                        <div>
                          <small>PICKUP</small>
                          <p>{request.pickup}</p>
                        </div>
                      </div>
                      <div>
                        <span className="request-destination-dot"></span>
                        <div>
                          <small>DESTINATION</small>
                          <p>{request.destination}</p>
                        </div>
                      </div>
                    </div>

                    <div className="driver-request-actions">
                      <button
                        className="request-dismiss"
                        onClick={() => handleRequest(request.id, false)}
                      >
                        Dismiss
                      </button>
                      <button
                        className="request-accept"
                        onClick={() => handleRequest(request.id, true)}
                      >
                        Accept ride →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="driver-vehicle-card">
            <div className="driver-section-heading compact">
              <div>
                <span className="driver-section-kicker">YOUR VEHICLE</span>
                <h2>Vehicle overview</h2>
              </div>
              <span className="vehicle-icon">🚕</span>
            </div>

            <div className="vehicle-illustration">🚖</div>

            <h3>Your registered vehicle</h3>
            <p>Vehicle details will appear here after account integration.</p>

            <div className="vehicle-detail-row">
              <span>Vehicle type</span>
              <strong>Not connected</strong>
            </div>
            <div className="vehicle-detail-row">
              <span>Seat capacity</span>
              <strong>Not connected</strong>
            </div>

            <button
              className="vehicle-settings-button"
              onClick={() => setActiveMenu("Vehicle Settings")}
            >
              Vehicle settings →
            </button>
          </div>
        </section>

        <footer className="driver-footer">
          <span>© 2026 ShareWay</span>
          <span>Drive smarter. Travel together.</span>
        </footer>
      </main>
    </div>
  );
}

export default DriverDashboard;

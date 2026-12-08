
import { useState } from "react";
import "./PassengerPages.css";

function MyJourneys() {
  const [activeTab, setActiveTab] = useState("Upcoming");

  const journeys = {
    Upcoming: [
      {
        from: "Vadodara Railway Station",
        to: "Akota",
        date: "12 Dec 2026",
        time: "10:30 AM",
        status: "Upcoming",
      },
      {
        from: "Alkapuri",
        to: "Manjalpur",
        date: "15 Dec 2026",
        time: "05:00 PM",
        status: "Upcoming",
      },
    ],
    Completed: [
      {
        from: "Gotri",
        to: "Sayajigunj",
        date: "02 Dec 2026",
        time: "09:00 AM",
        status: "Completed",
      },
    ],
    Cancelled: [
      {
        from: "Akota",
        to: "Fatehgunj",
        date: "28 Nov 2026",
        time: "06:30 PM",
        status: "Cancelled",
      },
    ],
  };

  return (
    <div className="passenger-page-content">
      <div className="passenger-page-heading">
        <span className="passenger-section-kicker">
          YOUR TRAVEL HISTORY
        </span>
        <h1>My journeys.</h1>
        <p>Keep track of your shared rides and travel plans.</p>
      </div>

      <div className="passenger-page-tabs">
        {Object.keys(journeys).map((tab) => (
          <button
            key={tab}
            type="button"
            className={activeTab === tab ? "selected" : ""}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
            <span>{journeys[tab].length}</span>
          </button>
        ))}
      </div>

      <div className="passenger-journey-list">
        {journeys[activeTab].map((journey, index) => (
          <div className="passenger-history-card" key={index}>
            <div className="passenger-history-icon">⌖</div>

            <div className="passenger-history-route">
              <span>FROM</span>
              <h3>{journey.from}</h3>

              <div className="passenger-history-line"></div>

              <span>TO</span>
              <h3>{journey.to}</h3>
            </div>

            <div className="passenger-history-info">
              <p>{journey.date}</p>
              <p className="journey-time">{journey.time}</p>

              <span
                className={`journey-status ${journey.status.toLowerCase()}`}
              >
                {journey.status}
              </span>
            </div>
          </div>
        ))}
      </div>

      <p className="passenger-page-note">
        Sample journey information for frontend demonstration.
      </p>
    </div>
  );
}

export default MyJourneys;

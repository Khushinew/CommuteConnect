
import { useState } from "react";
import {
  MapPin,
  Clock,
  CalendarDays,
  CarFront,
  UserRound,
  CheckCircle2,
  XCircle,
  Star,
  MessageSquare,
  Users,
  IndianRupee,
  ShieldCheck
} from "lucide-react";
import "./PassengerPages.css";

function MyJourneys() {
  const [activeTab, setActiveTab] = useState("Upcoming");
  const [feedback, setFeedback] = useState({});
  const [ratings, setRatings] = useState({});

  const journeys = {
    Upcoming: [
      {
        id: 1,
        from: "Vadodara Railway Station",
        to: "Akota",
        date: "12 Dec 2026",
        time: "10:30 AM",
        passengers: 2,
        vehicle: "Auto Rickshaw",
        driver: "Rahul Sharma",
        phone: "+91 98765 43210",
        fare: 80,
        status: "Upcoming"
      }
    ],

    Completed: [
      {
        id: 2,
        from: "Gotri",
        to: "Sayajigunj",
        date: "02 Dec 2026",
        time: "09:00 AM",
        passengers: 1,
        vehicle: "Car",
        driver: "Amit Patel",
        phone: "+91 98765 12345",
        fare: 120,
        status: "Completed"
      },
      {
        id: 3,
        from: "Alkapuri",
        to: "Manjalpur",
        date: "28 Nov 2026",
        time: "05:00 PM",
        passengers: 2,
        vehicle: "Auto Rickshaw",
        driver: "Karan Shah",
        phone: "+91 98765 67890",
        fare: 60,
        status: "Completed"
      }
    ],

    Cancelled: [
      {
        id: 4,
        from: "Akota",
        to: "Fatehgunj",
        date: "25 Nov 2026",
        time: "06:30 PM",
        driver: "Rahul Mehta",
        vehicle: "Car",
        cancelledBy: "Driver",
        reason: "Unable to complete the trip."
      },
      {
        id: 5,
        from: "Fatehgunj",
        to: "Alkapuri",
        date: "20 Nov 2026",
        time: "11:00 AM",
        driver: null,
        vehicle: "Auto Rickshaw",
        cancelledBy: "Passenger",
        reason: "Change in travel plans."
      }
    ]
  };

  const handleRating = (journeyId, rating) => {
    setRatings((prev) => ({
      ...prev,
      [journeyId]: rating
    }));
  };

  const handleFeedback = (journeyId, value) => {
    setFeedback((prev) => ({
      ...prev,
      [journeyId]: value
    }));
  };

  const submitFeedback = (journeyId) => {
    if (!ratings[journeyId]) {
      alert("Please select a star rating.");
      return;
    }

    alert("Thank you! Your feedback has been recorded in this demo.");
  };

  const tabCounts = {
    Upcoming: journeys.Upcoming.length,
    Completed: journeys.Completed.length,
    Cancelled: journeys.Cancelled.length
  };

  return (
    <div className="passenger-page-content my-journeys-page">
      <div className="passenger-page-heading">
        <span className="passenger-section-kicker">
          YOUR SHAREWAY ACTIVITY
        </span>
        <h1>My journeys.</h1>
        <p>
          Keep track of your rides, completed trips and cancellation history.
        </p>
      </div>

      <div className="passenger-page-tabs journey-tabs">
        {Object.keys(journeys).map((tab) => (
          <button
            key={tab}
            type="button"
            className={activeTab === tab ? "selected" : ""}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
            <span>{tabCounts[tab]}</span>
          </button>
        ))}
      </div>

      {activeTab === "Upcoming" && (
        <div className="my-journey-section">
          {journeys.Upcoming.length > 0 ? (
            journeys.Upcoming.map((journey) => (
              <div className="my-journey-card" key={journey.id}>
                <div className="journey-card-top">
                  <div>
                    <span className="journey-card-kicker">
                      CURRENT CONFIRMED RIDE
                    </span>
                    <h2>Your upcoming journey</h2>
                  </div>
                  <span className="journey-status upcoming">
                    Upcoming
                  </span>
                </div>

                <div className="journey-route-details">
                  <div className="journey-location">
                    <MapPin size={18} />
                    <div>
                      <span>PICKUP LOCATION</span>
                      <h3>{journey.from}</h3>
                    </div>
                  </div>

                  <div className="journey-route-connector" />

                  <div className="journey-location">
                    <MapPin size={18} />
                    <div>
                      <span>DESTINATION</span>
                      <h3>{journey.to}</h3>
                    </div>
                  </div>
                </div>

                <div className="journey-detail-grid">
                  <div>
                    <CalendarDays size={17} />
                    <span>{journey.date}</span>
                  </div>
                  <div>
                    <Clock size={17} />
                    <span>{journey.time}</span>
                  </div>
                  <div>
                    <CarFront size={17} />
                    <span>{journey.vehicle}</span>
                  </div>
                  <div>
                    <Users size={17} />
                    <span>{journey.passengers} passengers</span>
                  </div>
                  <div>
                    <IndianRupee size={17} />
                    <span>₹{journey.fare}</span>
                  </div>
                </div>

                <div className="journey-driver-card">
                  <div className="journey-driver-avatar">
                    <UserRound size={23} />
                  </div>
                  <div className="journey-driver-info">
                    <span>YOUR DRIVER</span>
                    <h3>{journey.driver}</h3>
                    <p>{journey.phone}</p>
                  </div>
                  <ShieldCheck size={23} className="journey-driver-shield" />
                </div>
              </div>
            ))
          ) : (
            <div className="journey-empty-state">
              <CalendarDays size={35} />
              <h3>No upcoming journey</h3>
              <p>
                Your next confirmed ride will appear here once a driver
                accepts your request.
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === "Completed" && (
        <div className="my-journey-section">
          <div className="journey-history-heading">
            <div>
              <h2>Completed rides</h2>
              <p>Your complete ShareWay travel history.</p>
            </div>
            <span>{journeys.Completed.length} rides</span>
          </div>

          {journeys.Completed.length > 0 ? (
            journeys.Completed.map((journey) => (
              <div className="my-journey-card completed-card" key={journey.id}>
                <div className="journey-card-top">
                  <div>
                    <span className="journey-card-kicker">
                      COMPLETED JOURNEY
                    </span>
                    <h2>{journey.from} → {journey.to}</h2>
                  </div>
                  <span className="journey-status completed">
                    <CheckCircle2 size={14} /> Completed
                  </span>
                </div>

                <div className="journey-history-meta">
                  <span><CalendarDays size={15} /> {journey.date}</span>
                  <span><Clock size={15} /> {journey.time}</span>
                  <span><CarFront size={15} /> {journey.vehicle}</span>
                  <span><IndianRupee size={15} /> ₹{journey.fare}</span>
                </div>

                <div className="journey-driver-card">
                  <div className="journey-driver-avatar">
                    <UserRound size={23} />
                  </div>
                  <div className="journey-driver-info">
                    <span>DRIVER DETAILS</span>
                    <h3>{journey.driver}</h3>
                    <p>{journey.phone}</p>
                  </div>
                </div>

                <div className="journey-feedback">
                  <div className="journey-feedback-heading">
                    <MessageSquare size={18} />
                    <div>
                      <h3>Rate your driver</h3>
                      <p>How was your ride experience?</p>
                    </div>
                  </div>

                  <div className="journey-rating-stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => handleRating(journey.id, star)}
                        aria-label={`Rate ${star} stars`}
                        className={
                          (ratings[journey.id] || 0) >= star
                            ? "active"
                            : ""
                        }
                      >
                        <Star size={25} fill="currentColor" />
                      </button>
                    ))}
                    {ratings[journey.id] && (
                      <span>{ratings[journey.id]}/5</span>
                    )}
                  </div>

                  <textarea
                    placeholder="Write your feedback about the driver..."
                    value={feedback[journey.id] || ""}
                    onChange={(e) =>
                      handleFeedback(journey.id, e.target.value)
                    }
                    rows={3}
                  />

                  <button
                    type="button"
                    className="journey-feedback-submit"
                    onClick={() => submitFeedback(journey.id)}
                  >
                    Submit feedback
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="journey-empty-state">
              <CheckCircle2 size={35} />
              <h3>No completed rides yet</h3>
              <p>Your completed rides will be saved here.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === "Cancelled" && (
        <div className="my-journey-section">
          <div className="journey-history-heading">
            <div>
              <h2>Cancelled rides</h2>
              <p>See which rides were cancelled and by whom.</p>
            </div>
            <span>{journeys.Cancelled.length} rides</span>
          </div>

          {journeys.Cancelled.length > 0 ? (
            journeys.Cancelled.map((journey) => (
              <div className="my-journey-card cancelled-card" key={journey.id}>
                <div className="journey-card-top">
                  <div>
                    <span className="journey-card-kicker">
                      CANCELLED JOURNEY
                    </span>
                    <h2>{journey.from} → {journey.to}</h2>
                  </div>
                  <span className="journey-status cancelled">
                    <XCircle size={14} /> Cancelled
                  </span>
                </div>

                <div className="journey-history-meta">
                  <span><CalendarDays size={15} /> {journey.date}</span>
                  <span><Clock size={15} /> {journey.time}</span>
                  <span><CarFront size={15} /> {journey.vehicle}</span>
                </div>

                <div className="journey-cancellation-info">
                  <div>
                    <span>CANCELLED BY</span>
                    <h3>{journey.cancelledBy}</h3>
                  </div>
                  {journey.driver && (
                    <div>
                      <span>DRIVER</span>
                      <h3>{journey.driver}</h3>
                    </div>
                  )}
                  <div>
                    <span>REASON</span>
                    <p>{journey.reason}</p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="journey-empty-state">
              <XCircle size={35} />
              <h3>No cancelled rides</h3>
              <p>Your cancelled rides will appear here.</p>
            </div>
          )}
        </div>
      )}

      <p className="passenger-page-note">
        Journey information is currently sample frontend data.
      </p>
    </div>
  );
}

export default MyJourneys;

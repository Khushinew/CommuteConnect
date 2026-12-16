
import { useEffect, useState } from "react";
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

import {
  getPassengerJourneys,
  submitPassengerFeedback
} from "../../services/passengerApi";

import "./PassengerPages.css";

// Convert backend UTC timestamps into Indian Standard Time
function formatDateTime(value) {
  if (!value) {
    return {
      date: "Not available",
      time: "Not available"
    };
  }

  // Backend sends UTC timestamps without a timezone suffix
  const utcDateString = /Z$|[+-]\d{2}:\d{2}$/.test(value)
    ? value
    : `${value}Z`;

  const date = new Date(utcDateString);

  if (Number.isNaN(date.getTime())) {
    return {
      date: "Not available",
      time: "Not available"
    };
  }

  return {
    date: date.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric"
    }),

    time: date.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    })
  };
}

function getDriverName(driver) {
  if (!driver) return "Waiting for driver";

  if (typeof driver === "string") {
    return driver;
  }

  return (
    driver.full_name ||
    driver.name ||
    driver.driver_name ||
    "Driver assigned"
  );
}

function getDriverPhone(driver) {
  if (!driver || typeof driver !== "object") {
    return "";
  }

  return driver.mobile || driver.phone || driver.phone_number || "";
}

function MyJourneys({ user }) {
  const [activeTab, setActiveTab] = useState("Upcoming");
  const [feedback, setFeedback] = useState({});
  const [ratings, setRatings] = useState({});
  const [journeys, setJourneys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingFeedback, setSavingFeedback] = useState({});
  const [submittedFeedback, setSubmittedFeedback] = useState({});

  const passengerId = user?.shareway_id;

  useEffect(() => {
    let isMounted = true;

    const fetchJourneys = async () => {
      if (!passengerId) {
        setJourneys([]);
        setLoading(false);
        setError("Passenger information is unavailable. Please log in again.");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await getPassengerJourneys(passengerId);

        if (isMounted) {
          const records = Array.isArray(data) ? data : [];

          setJourneys(records);

          const savedRatings = {};
          const savedComments = {};
          const savedFeedback = {};

          records.forEach((journey) => {
            if (journey.feedback) {
              savedRatings[journey._id] = journey.feedback.rating;
              savedComments[journey._id] = journey.feedback.comment || "";
              savedFeedback[journey._id] = true;
            }
          });

          setRatings(savedRatings);
          setFeedback(savedComments);
          setSubmittedFeedback(savedFeedback);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load your journeys.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchJourneys();

    return () => {
      isMounted = false;
    };
  }, [passengerId]);

  const getStatus = (journey) =>
    String(journey.status || "pending").toLowerCase();

  const upcomingJourneys = journeys.filter((journey) =>
    ["pending", "accepted"].includes(getStatus(journey))
  );

  const completedJourneys = journeys.filter(
    (journey) => getStatus(journey) === "completed"
  );

  const cancelledJourneys = journeys.filter(
    (journey) => getStatus(journey) === "cancelled"
  );

  const tabJourneys = {
    Upcoming: upcomingJourneys,
    Completed: completedJourneys,
    Cancelled: cancelledJourneys
  };

  const tabCounts = {
    Upcoming: upcomingJourneys.length,
    Completed: completedJourneys.length,
    Cancelled: cancelledJourneys.length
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

  const submitFeedback = async (journeyId) => {
    if (!ratings[journeyId]) {
      alert("Please select a star rating.");
      return;
    }

    try {
      setSavingFeedback((prev) => ({
        ...prev,
        [journeyId]: true
      }));

      await submitPassengerFeedback(
        journeyId,
        passengerId,
        ratings[journeyId],
        feedback[journeyId] || ""
      );

      setSubmittedFeedback((prev) => ({
        ...prev,
        [journeyId]: true
      }));

      setJourneys((prev) =>
        prev.map((journey) =>
          journey._id === journeyId
            ? {
                ...journey,
                feedback: {
                  rating: ratings[journeyId],
                  comment: feedback[journeyId] || "",
                  submitted_at: new Date().toISOString()
                }
              }
            : journey
        )
      );

      alert("Your feedback has been submitted successfully!");
    } catch (error) {
      alert(error.message || "Unable to submit feedback.");
    } finally {
      setSavingFeedback((prev) => ({
        ...prev,
        [journeyId]: false
      }));
    }
  };

  const getJourneyDetails = (journey) => {
    const dateTime = formatDateTime(journey.requested_at);

    const driver =
      journey.driver || journey.selected_vehicle?.driver;

    return {
      id: journey._id,
      from: journey.pickup || "Not available",
      to: journey.destination || "Not available",
      date: dateTime.date,
      time: dateTime.time,
      passengers: journey.passenger_count || 1,
      vehicle: journey.selected_vehicle?.name || "Not selected",
      driver: getDriverName(driver),
      phone: getDriverPhone(driver),
      fare: journey.selected_vehicle?.fare,
      status: getStatus(journey),
      cancelledBy: journey.cancelled_by || "Not available",
      reason: journey.cancellation_reason || "No reason provided"
    };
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
        {Object.keys(tabJourneys).map((tab) => (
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

      {loading && (
        <div className="journey-empty-state">
          <Clock size={35} />
          <h3>Loading your journeys...</h3>
          <p>Please wait while we retrieve your ride history.</p>
        </div>
      )}

      {!loading && error && (
        <div className="journey-empty-state">
          <XCircle size={35} />
          <h3>Unable to load journeys</h3>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          {activeTab === "Upcoming" && (
            <div className="my-journey-section">
              {upcomingJourneys.length > 0 ? (
                upcomingJourneys.map((item) => {
                  const journey = getJourneyDetails(item);

                  return (
                    <div className="my-journey-card" key={journey.id}>
                      <div className="journey-card-top">
                        <div>
                          <span className="journey-card-kicker">
                            YOUR UPCOMING RIDE
                          </span>

                          <h2>Your upcoming journey</h2>
                        </div>

                        <span className="journey-status upcoming">
                          {journey.status === "accepted"
                            ? "Accepted"
                            : "Pending"}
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
                          <span>
                            {journey.fare != null
                              ? `₹${journey.fare}`
                              : "Fare not available"}
                          </span>
                        </div>
                      </div>

                      <div className="journey-driver-card">
                        <div className="journey-driver-avatar">
                          <UserRound size={23} />
                        </div>

                        <div className="journey-driver-info">
                          <span>YOUR DRIVER</span>
                          <h3>{journey.driver}</h3>

                          <p>
                            {journey.phone || (
                              journey.status === "accepted"
                                ? "Driver contact not available"
                                : "Waiting for driver acceptance"
                            )}
                          </p>
                        </div>

                        {journey.status === "accepted" && (
                          <ShieldCheck
                            size={23}
                            className="journey-driver-shield"
                          />
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="journey-empty-state">
                  <CalendarDays size={35} />
                  <h3>No upcoming journey</h3>
                  <p>
                    Your pending and accepted ride requests will appear here.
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

                <span>{completedJourneys.length} rides</span>
              </div>

              {completedJourneys.length > 0 ? (
                completedJourneys.map((item) => {
                  const journey = getJourneyDetails(item);

                  return (
                    <div
                      className="my-journey-card completed-card"
                      key={journey.id}
                    >
                      <div className="journey-card-top">
                        <div>
                          <span className="journey-card-kicker">
                            COMPLETED JOURNEY
                          </span>

                          <h2>
                            {journey.from} → {journey.to}
                          </h2>
                        </div>

                        <span className="journey-status completed">
                          <CheckCircle2 size={14} />
                          Completed
                        </span>
                      </div>

                      <div className="journey-history-meta">
                        <span>
                          <CalendarDays size={15} />
                          {journey.date}
                        </span>

                        <span>
                          <Clock size={15} />
                          {journey.time}
                        </span>

                        <span>
                          <CarFront size={15} />
                          {journey.vehicle}
                        </span>

                        <span>
                          <IndianRupee size={15} />
                          {journey.fare != null
                            ? `₹${journey.fare}`
                            : "Fare unavailable"}
                        </span>
                      </div>

                      <div className="journey-driver-card">
                        <div className="journey-driver-avatar">
                          <UserRound size={23} />
                        </div>

                        <div className="journey-driver-info">
                          <span>DRIVER DETAILS</span>
                          <h3>{journey.driver}</h3>
                          <p>{journey.phone || "Contact not available"}</p>
                        </div>
                      </div>

                      <div className="journey-feedback">
                        <div className="journey-feedback-heading">
                          <MessageSquare size={18} />

                          <div>
                            <h3>
                              {submittedFeedback[journey.id]
                                ? "Your feedback"
                                : "Rate your driver"}
                            </h3>

                            <p>
                              {submittedFeedback[journey.id]
                                ? "Thank you for sharing your experience."
                                : "How was your ride experience?"}
                            </p>
                          </div>
                        </div>

                        <div className="journey-rating-stars">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              type="button"
                              key={star}
                              disabled={
                                submittedFeedback[journey.id] ||
                                savingFeedback[journey.id]
                              }
                              onClick={() =>
                                handleRating(journey.id, star)
                              }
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
                          disabled={
                            submittedFeedback[journey.id] ||
                            savingFeedback[journey.id]
                          }
                          onChange={(e) =>
                            handleFeedback(journey.id, e.target.value)
                          }
                          rows={3}
                        />

                        {submittedFeedback[journey.id] ? (
                          <p className="journey-feedback-saved">
                            <CheckCircle2 size={16} />
                            Feedback submitted
                          </p>
                        ) : (
                          <button
                            type="button"
                            className="journey-feedback-submit"
                            disabled={savingFeedback[journey.id]}
                            onClick={() => submitFeedback(journey.id)}
                          >
                            {savingFeedback[journey.id]
                              ? "Submitting..."
                              : "Submit feedback"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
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

                <span>{cancelledJourneys.length} rides</span>
              </div>

              {cancelledJourneys.length > 0 ? (
                cancelledJourneys.map((item) => {
                  const journey = getJourneyDetails(item);

                  return (
                    <div
                      className="my-journey-card cancelled-card"
                      key={journey.id}
                    >
                      <div className="journey-card-top">
                        <div>
                          <span className="journey-card-kicker">
                            CANCELLED JOURNEY
                          </span>

                          <h2>
                            {journey.from} → {journey.to}
                          </h2>
                        </div>

                        <span className="journey-status cancelled">
                          <XCircle size={14} />
                          Cancelled
                        </span>
                      </div>

                      <div className="journey-history-meta">
                        <span>
                          <CalendarDays size={15} />
                          {journey.date}
                        </span>

                        <span>
                          <Clock size={15} />
                          {journey.time}
                        </span>

                        <span>
                          <CarFront size={15} />
                          {journey.vehicle}
                        </span>
                      </div>

                      <div className="journey-cancellation-info">
                        <div>
                          <span>CANCELLED BY</span>
                          <h3>{journey.cancelledBy}</h3>
                        </div>

                        <div>
                          <span>DRIVER</span>
                          <h3>{journey.driver}</h3>
                        </div>

                        <div>
                          <span>REASON</span>
                          <p>{journey.reason}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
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
            Your journey information is retrieved from your ShareWay account.
          </p>
        </>
      )}
    </div>
  );
}

export default MyJourneys;

import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import ShareWayMap from "../components/ShareWayMap";
import "./DriverDashboard.css";

const API_BASE_URL = "http://127.0.0.1:8000";

function DriverDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const user = location.state?.user || {};
  const userName = user.full_name || "Driver";
  const driverId = user.shareway_id;

  const [activeMenu, setActiveMenu] = useState("Overview");
  const [isOnline, setIsOnline] = useState(false);
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [currentCoordinates, setCurrentCoordinates] = useState(null);
  const [notice, setNotice] = useState("");

  const [requests, setRequests] = useState([]);
  const [acceptedRides, setAcceptedRides] = useState([]);
  const [tripHistory, setTripHistory] = useState([]);

  // Demand-based driver recommendations
  const [driverRecommendations, setDriverRecommendations] = useState(null);
  const [isRecommendationsLoading, setIsRecommendationsLoading] = useState(false);
  const [recommendationsError, setRecommendationsError] = useState("");

  const [isRequestsLoading, setIsRequestsLoading] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [processingRequestId, setProcessingRequestId] = useState(null);

  const watchIdRef = useRef(null);
  const heartbeatRef = useRef(null);
  const latestPositionRef = useRef(null);

  const lastLocationSentAtRef = useRef(0);
  const locationUpdateInProgressRef = useRef(false);
  const isMountedRef = useRef(true);

  // -----------------------------------------
  // COMMON ERROR HANDLING
  // -----------------------------------------

  const getErrorMessage = (detail, fallback) => {
    if (typeof detail === "string") return detail;

    if (detail && typeof detail === "object") {
      return detail.message || fallback;
    }

    return fallback;
  };

  const formatLocation = (location) => {
    if (!location) return "Location not provided";

    if (typeof location === "string") return location;

    return (
      location.name ||
      location.address ||
      "Location not provided"
    );
  };

  const getPassengerName = (request) => {
    return (
      request.passenger_name ||
      request.passenger_id ||
      "Passenger"
    );
  };

  // -----------------------------------------
  // STOP GPS WATCHER
  // -----------------------------------------

  const stopGPSWatcher = () => {
    if (
      watchIdRef.current !== null &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    if (heartbeatRef.current !== null) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  };

  // -----------------------------------------
  // GPS CLEANUP
  // -----------------------------------------

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;

      stopGPSWatcher();

      latestPositionRef.current = null;
      locationUpdateInProgressRef.current = false;
    };
  }, []);

  // -----------------------------------------
  // UPDATE LIVE COORDINATES
  // -----------------------------------------

  const updateCurrentCoordinates = (position) => {
    setCurrentCoordinates({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
    });
  };

  // -----------------------------------------
  // SEND DRIVER LOCATION
  // -----------------------------------------

  const sendDriverLocation = async (position, endpoint) => {
    const response = await fetch(
      `${API_BASE_URL}/driver-location/${endpoint}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          driver_id: driverId,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }),
      }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        getErrorMessage(
          result.detail,
          "Unable to update driver location."
        )
      );
    }

    return result;
  };

  // -----------------------------------------
  // CONTINUOUS GPS TRACKING + HEARTBEAT
  // -----------------------------------------

  const startGPSTracking = () => {
    if (!navigator.geolocation) {
      setNotice("Your browser does not support location tracking.");
      return;
    }

    stopGPSWatcher();

    // Listen for actual GPS position changes
    watchIdRef.current = navigator.geolocation.watchPosition(
      (updatedPosition) => {
        if (!isMountedRef.current) return;

        // Store the latest GPS position
        latestPositionRef.current = updatedPosition;

        // Update map coordinates
        updateCurrentCoordinates(updatedPosition);
      },

      (error) => {
        if (!isMountedRef.current) return;

        const messages = {
          1: "Location permission denied. Allow location access in your browser settings.",
          2: "Your device cannot determine your current location.",
          3: "Location request timed out. Please try again.",
        };

        setNotice(
          messages[error.code] ||
          `GPS tracking error: ${error.message}`
        );
      },

      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 30000,
      }
    );

    // -----------------------------------------
    // SEND LOCATION EVERY 20 SECONDS
    // -----------------------------------------

    heartbeatRef.current = setInterval(async () => {
      if (
        !isMountedRef.current ||
        !latestPositionRef.current ||
        locationUpdateInProgressRef.current
      ) {
        return;
      }

      locationUpdateInProgressRef.current = true;

      try {
        await sendDriverLocation(
          latestPositionRef.current,
          "update"
        );

        lastLocationSentAtRef.current = Date.now();
      } catch (error) {
        if (isMountedRef.current) {
          setNotice(
            `Location update issue: ${error.message}`
          );
        }
      } finally {
        locationUpdateInProgressRef.current = false;
      }
    }, 20000);
  };

  // -----------------------------------------
  // LOAD DEMAND-BASED DRIVER RECOMMENDATIONS
  // -----------------------------------------

  const loadDriverRecommendations = async (showErrors = false) => {
    if (!driverId || !isOnline) return;

    setIsRecommendationsLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/driver-location/recommendations/${encodeURIComponent(driverId)}`
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data.detail,
            "Unable to load demand recommendations."
          )
        );
      }

      if (isMountedRef.current) {
        setDriverRecommendations(data);
        setRecommendationsError("");
      }
    } catch (error) {
      if (isMountedRef.current) {
        setDriverRecommendations(null);
        setRecommendationsError(error.message);
        if (showErrors) setNotice(error.message);
      }
    } finally {
      if (isMountedRef.current) {
        setIsRecommendationsLoading(false);
      }
    }
  };

  // -----------------------------------------
  // LOAD AVAILABLE PASSENGER REQUESTS
  // -----------------------------------------

  const loadAvailableRequests = async (showErrors = true) => {
    if (!driverId || !isOnline) return;

    setIsRequestsLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/driver-requests/${encodeURIComponent(driverId)}/available`
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data.detail,
            "Unable to retrieve passenger requests."
          )
        );
      }

      if (isMountedRef.current) {
        setRequests(data.requests || []);
      }
    } catch (error) {
      if (isMountedRef.current && showErrors) {
        setNotice(error.message);
      }
    } finally {
      if (isMountedRef.current) {
        setIsRequestsLoading(false);
      }
    }
  };

  // -----------------------------------------
  // LOAD DRIVER HISTORY
  // -----------------------------------------

  const loadDriverHistory = async () => {
    if (!driverId) return;

    setIsHistoryLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/driver-requests/${encodeURIComponent(driverId)}/history`
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data.detail,
            "Unable to retrieve driver history."
          )
        );
      }

      const journeys = data.journeys || [];

      if (isMountedRef.current) {
        // Only accepted rides remain in the active-rides section.
        setAcceptedRides(
          journeys.filter(
            (ride) =>
              ride.status === "accepted" &&
              ride.driver_history_status !== "cancelled_by_passenger"
          )
        );

        // Include completed, rejected, and passenger-cancelled requests
        // in the existing Trip History page.
        const historyItems = journeys.map((ride) => {
          let historyStatus = ride.driver_history_status;

          // Fallback for older API responses.
          if (!historyStatus) {
            if (ride.status === "completed") historyStatus = "completed";
            else if (ride.status === "accepted") historyStatus = "accepted";
            else if (
              ride.status === "cancelled" ||
              ride.status === "cancelled_by_passenger"
            ) {
              historyStatus = "cancelled_by_passenger";
            } else if ((ride.rejected_by || []).includes(driverId)) {
              historyStatus = "rejected";
            }
          }

          const statusLabels = {
            completed: "Completed",
            accepted: "Accepted",
            rejected: "Rejected by Driver",
            cancelled_by_passenger: "Cancelled by Passenger",
          };

          const activityDate =
            ride.completed_at ||
            ride.cancelled_at ||
            ride.accepted_at ||
            ride.requested_at;

          return {
            id: ride._id,
            passenger: getPassengerName(ride),
            route: `${formatLocation(ride.pickup)} → ${formatLocation(ride.destination)}`,
            date: activityDate
              ? new Date(activityDate).toLocaleDateString()
              : "—",
            distance: "—",
            fare: ride.selected_vehicle?.fare ?? 0,
            status: statusLabels[historyStatus] || "—",
            statusKey: historyStatus,
          };
        }).filter((trip) => trip.statusKey);

        setTripHistory(historyItems);
      }
    } catch (error) {
      if (isMountedRef.current) {
        setNotice(error.message);
      }
    } finally {
      if (isMountedRef.current) {
        setIsHistoryLoading(false);
      }
    }
  };

  // -----------------------------------------
  // REFRESH RECOMMENDATIONS WHILE ONLINE
  // -----------------------------------------

  useEffect(() => {
    if (!isOnline || !driverId) {
      setDriverRecommendations(null);
      setRecommendationsError("");
      setIsRecommendationsLoading(false);
      return;
    }

    loadDriverRecommendations();

    const interval = setInterval(() => {
      loadDriverRecommendations();
    }, 60000);

    return () => clearInterval(interval);
  }, [isOnline, driverId]);

  // -----------------------------------------
  // REFRESH REQUESTS WHILE ONLINE
  // -----------------------------------------

  useEffect(() => {
    if (!isOnline || !driverId) return;

    loadAvailableRequests();

    const interval = setInterval(() => {
      loadAvailableRequests(false);
    }, 10000);

    return () => clearInterval(interval);
  }, [isOnline, driverId]);

  // -----------------------------------------
  // LOAD HISTORY ON DASHBOARD OPEN
  // -----------------------------------------

  useEffect(() => {
    if (driverId) {
      loadDriverHistory();
    }
  }, [driverId]);

  // -----------------------------------------
  // GO ONLINE
  // -----------------------------------------

  const handleGoOnline = () => {
    if (isLocationLoading || isOnline) return;

    if (!driverId) {
      setNotice("Driver ShareWay ID is missing. Please log in again.");
      return;
    }

    if (!navigator.geolocation) {
      setNotice("Your browser does not support GPS location.");
      return;
    }

    if (!window.isSecureContext) {
      setNotice("Location access requires HTTPS or localhost.");
      return;
    }

    setIsLocationLoading(true);
    setNotice("Finding your current location. Please wait...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await sendDriverLocation(position, "go-online");

          if (!isMountedRef.current) return;

          updateCurrentCoordinates(position);

          // Save the first position for heartbeat updates
          latestPositionRef.current = position;

          setIsOnline(true);

          lastLocationSentAtRef.current = Date.now();

          setNotice(
            `You are online! GPS accuracy: approximately ${Math.round(
              position.coords.accuracy
            )} metres.`
          );

          // Start continuous GPS tracking and heartbeat
          startGPSTracking();
        } catch (error) {
          if (isMountedRef.current) {
            setIsOnline(false);
            setCurrentCoordinates(null);
            latestPositionRef.current = null;
            setNotice(error.message);
          }
        } finally {
          if (isMountedRef.current) {
            setIsLocationLoading(false);
          }
        }
      },

      (error) => {
        if (!isMountedRef.current) return;

        const messages = {
          1: "Location permission denied. Allow location access to go online.",
          2: "Your current location is unavailable. Check device location settings.",
          3: "GPS request timed out. Please try again.",
        };

        setNotice(
          messages[error.code] ||
          error.message ||
          "Unable to get your current location."
        );

        setIsLocationLoading(false);
      },

      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 30000,
      }
    );
  };

  // -----------------------------------------
  // GO OFFLINE
  // -----------------------------------------

  const handleGoOffline = async () => {
    if (isLocationLoading) return false;

    if (!driverId) {
      setNotice("Driver ShareWay ID is missing.");
      return false;
    }

    setIsLocationLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/driver-location/go-offline`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            driver_id: driverId,
          }),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            result.detail,
            "Unable to take driver offline."
          )
        );
      }

      // Stop both GPS watcher and heartbeat
      stopGPSWatcher();

      latestPositionRef.current = null;
      locationUpdateInProgressRef.current = false;

      setIsOnline(false);
      setCurrentCoordinates(null);
      setRequests([]);

      setNotice(
        "You are offline. Live location tracking has stopped."
      );

      return true;
    } catch (error) {
      setNotice(error.message);
      return false;
    } finally {
      setIsLocationLoading(false);
    }
  };

  // -----------------------------------------
  // ONLINE / OFFLINE BUTTON
  // -----------------------------------------

  const handleOnlineToggle = () => {
    if (isLocationLoading) return;

    if (isOnline) {
      handleGoOffline();
    } else {
      handleGoOnline();
    }
  };

  // -----------------------------------------
  // JOURNEY LOCATION SELECTION
  // -----------------------------------------

  const [journeyStart, setJourneyStart] = useState(null);
  const [journeyDestination, setJourneyDestination] = useState(null);
  const [locationToSelect, setLocationToSelect] = useState("start");

  const handleJourneyLocationSelect = (coordinates) => {
    const latitude = Array.isArray(coordinates)
      ? coordinates[0]
      : coordinates.latitude;

    const longitude = Array.isArray(coordinates)
      ? coordinates[1]
      : coordinates.longitude;

    const selectedLocation = {
      name:
        locationToSelect === "start"
          ? "Driver starting point"
          : "Driver destination",
      latitude,
      longitude,
    };

    if (locationToSelect === "start") {
      setJourneyStart(selectedLocation);
    } else {
      setJourneyDestination(selectedLocation);
    }
  };

  // -----------------------------------------
  // ACCEPT / REJECT PASSENGER REQUEST
  // -----------------------------------------

  const handleRequest = async (requestId, accepted) => {
    if (!driverId || !requestId) {
      setNotice("Driver ID or passenger request ID is missing.");
      return;
    }

    if (!isOnline) {
      setNotice("You must be online to manage ride requests.");
      return;
    }

    setProcessingRequestId(requestId);

    try {
      const action = accepted ? "accept" : "reject";

      const response = await fetch(
        `${API_BASE_URL}/driver-requests/${encodeURIComponent(requestId)}/${action}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            driver_id: driverId,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data.detail,
            accepted
              ? "Unable to accept this ride."
              : "Unable to dismiss this ride."
          )
        );
      }

      setNotice(
        data.message ||
        (accepted
          ? "Passenger request accepted successfully."
          : "Passenger request dismissed.")
      );

      await Promise.all([
        loadAvailableRequests(false),
        loadDriverHistory(),
      ]);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setProcessingRequestId(null);
    }
  };

  // -----------------------------------------
  // COMPLETE ACCEPTED RIDE
  // -----------------------------------------

  const handleCompleteRide = async (requestId) => {
    if (!driverId || !requestId) return;

    setProcessingRequestId(requestId);

    try {
      const response = await fetch(
        `${API_BASE_URL}/driver-requests/${encodeURIComponent(requestId)}/complete`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            driver_id: driverId,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data.detail,
            "Unable to complete this ride."
          )
        );
      }

      setNotice(data.message || "Ride completed successfully.");

      await loadDriverHistory();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setProcessingRequestId(null);
    }
  };
    // -----------------------------------------
  // VEHICLE DETAILS
  // -----------------------------------------

  const [vehicle, setVehicle] = useState({
    type: user.vehicle_type || "Auto Rickshaw",
    number: user.vehicle_number || "GJ 06 AB 1234",
    capacity: user.passenger_capacity || 3,
    model: "Bajaj RE",
  });

  // -----------------------------------------
  // PROFILE DETAILS
  // -----------------------------------------

  const [profile, setProfile] = useState({
    name: userName,
    email: user.email || "driver@example.com",
    mobile: user.mobile || "+91 98765 43210",
  });

  // -----------------------------------------
  // PASSWORD DETAILS
  // -----------------------------------------

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [earningsPeriod, setEarningsPeriod] = useState("Weekly");

  // -----------------------------------------
  // SIDEBAR MENU
  // -----------------------------------------

  const menuItems = [
    { icon: "⌂", name: "Overview" },
    { icon: "⌖", name: "Journey Map" },
    { icon: "♧", name: "Ride Requests" },
    { icon: "◷", name: "Trip History" },
    { icon: "₹", name: "Earnings" },
    { icon: "🚕", name: "Vehicle Settings" },
    { icon: "⚙", name: "Profile & Settings" },
  ];

  // -----------------------------------------
  // DEMO EARNINGS
  // -----------------------------------------

  const periodEarnings = {
    Today: {
      amount: "₹850",
      rides: "8",
      hours: "5.2 hrs",
      average: "₹106",
      chart: [30, 55, 40, 75, 50, 90, 65],
      labels: ["9 AM", "10 AM", "11 AM", "12 PM", "1 PM", "2 PM", "3 PM"],
    },
    Weekly: {
      amount: "₹5,450",
      rides: "42",
      hours: "31 hrs",
      average: "₹130",
      chart: [45, 70, 55, 90, 65, 100, 80],
      labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    },
    Monthly: {
      amount: "₹21,800",
      rides: "168",
      hours: "124 hrs",
      average: "₹130",
      chart: [50, 65, 75, 60, 90, 80, 100],
      labels: ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5", "Week 6", "Week 7"],
    },
  };

  const currentEarnings = periodEarnings[earningsPeriod];

  // -----------------------------------------
  // PAGE NAVIGATION
  // -----------------------------------------

  const changePage = (page) => {
    setActiveMenu(page);
    setNotice("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });

    if (page === "Trip History") {
      loadDriverHistory();
    }

    if (page === "Ride Requests" && isOnline) {
      loadAvailableRequests();
    }
  };

  // -----------------------------------------
  // SAVE VEHICLE
  // -----------------------------------------

  const handleSaveVehicle = (event) => {
    event.preventDefault();
    setNotice("Vehicle details saved in this demo session.");
  };

  // -----------------------------------------
  // SAVE PROFILE
  // -----------------------------------------

  const handleSaveProfile = (event) => {
    event.preventDefault();
    setNotice("Profile details saved in this demo session.");
  };

  // -----------------------------------------
  // CHANGE PASSWORD
  // -----------------------------------------

  const handleChangePassword = (event) => {
    event.preventDefault();

    if (passwordData.newPassword.length < 8) {
      setNotice("New password must contain at least 8 characters.");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setNotice("New password and confirm password do not match.");
      return;
    }

    setNotice(
      "Password details validated. Backend integration is required to update your password."
    );

    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  };

  // -----------------------------------------
  // REQUEST CARD
  // -----------------------------------------

  const renderRequestCard = (request) => {
    const requestId = request._id || request.id;
    const passengerName = getPassengerName(request);
    const passengerCount = request.passenger_count || 1;
    const pickup = formatLocation(request.pickup);
    const destination = formatLocation(request.destination);
    const fare = request.selected_vehicle?.fare ?? 0;
    const isProcessing = processingRequestId === requestId;

    return (
      <article className="driver-request-item" key={requestId}>
        <div className="driver-request-top">
          <div className="driver-request-avatar">
            {passengerName.charAt(0).toUpperCase()}
          </div>

          <div>
            <h3>{passengerName}</h3>
            <p>{passengerCount} passenger(s)</p>
          </div>

          <strong>₹{fare}</strong>
        </div>

        <div className="driver-request-route">
          <div>
            <span className="request-pickup-dot"></span>
            <div>
              <small>PICKUP</small>
              <p>{pickup}</p>
            </div>
          </div>

          <div>
            <span className="request-destination-dot"></span>
            <div>
              <small>DESTINATION</small>
              <p>{destination}</p>
            </div>
          </div>
        </div>

        <div className="driver-request-actions">
          <button
            className="request-dismiss"
            onClick={() => handleRequest(requestId, false)}
            disabled={isProcessing}
          >
            {isProcessing ? "Please wait..." : "Dismiss"}
          </button>

          <button
            className="request-accept"
            onClick={() => handleRequest(requestId, true)}
            disabled={isProcessing}
          >
            {isProcessing ? "Processing..." : "Accept ride →"}
          </button>
        </div>
      </article>
    );
  };

  // -----------------------------------------
  // OVERVIEW PAGE
  // -----------------------------------------

  const renderOverview = () => (
    <>
      <section className="driver-welcome">
        <div className="driver-welcome-content">
          <span className="driver-eyebrow">
            YOUR ROAD. YOUR OPPORTUNITY.
          </span>

          <h2>Welcome back, {userName}!</h2>

          <h1>
            Make every
            <br />
            ride <span>count.</span>
          </h1>

          <p>
            Connect with passengers travelling in your direction
            and make better use of every journey.
          </p>

          <button
            className={isOnline ? "driver-online-button active" : "driver-online-button"}
            onClick={handleOnlineToggle}
            disabled={isLocationLoading}
          >
            <span className="online-button-dot"></span>
            {isLocationLoading
              ? "Connecting..."
              : isOnline
              ? "Go Offline"
              : "Go Online"}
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
            <h2>{tripHistory.length}</h2>
            <span>Actual completed rides</span>
          </div>
        </div>

        <div className="driver-stat-card">
          <div className="driver-stat-icon purple">◷</div>
          <div>
            <p>Accepted rides</p>
            <h2>{acceptedRides.length}</h2>
            <span>Currently active</span>
          </div>
        </div>
      </section>

      <section className="driver-bottom-grid">
        <div className="driver-requests-card">
          <div className="driver-section-heading compact">
            <div>
              <span className="driver-section-kicker">
                NEARBY OPPORTUNITIES
              </span>
              <h2>Ride requests</h2>
            </div>

            <span className="driver-request-count">
              {requests.length} NEW
            </span>
          </div>

          {!isOnline ? (
            <div className="driver-empty-state">
              <div>🚕</div>
              <h3>Ready for your next ride?</h3>
              <p>Go online to view available passenger requests.</p>

              <button
                onClick={handleOnlineToggle}
                disabled={isLocationLoading}
              >
                Go online →
              </button>
            </div>
          ) : isRequestsLoading && requests.length === 0 ? (
            <div className="driver-empty-state">
              <h3>Loading passenger requests...</h3>
            </div>
          ) : requests.length === 0 ? (
            <div className="driver-empty-state">
              <div>✦</div>
              <h3>All caught up!</h3>
              <p>There are no available passenger requests right now.</p>
            </div>
          ) : (
            <div className="driver-request-list">
              {requests.slice(0, 2).map(renderRequestCard)}
            </div>
          )}

          <button
            className="driver-text-link"
            onClick={() => changePage("Ride Requests")}
          >
            View all ride requests →
          </button>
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

          <h3>{vehicle.model}</h3>
          <p>Your registered vehicle information.</p>

          <div className="vehicle-detail-row">
            <span>Vehicle type</span>
            <strong>{vehicle.type}</strong>
          </div>

          <div className="vehicle-detail-row">
            <span>Seat capacity</span>
            <strong>{vehicle.capacity} seats</strong>
          </div>

          <button
            className="vehicle-settings-button"
            onClick={() => changePage("Vehicle Settings")}
          >
            Vehicle settings →
          </button>
        </div>
      </section>

      {isOnline && (
        <section className="driver-overview-map-card">
          <div className="driver-section-heading compact">
            <div>
              <span className="driver-section-kicker">AI-POWERED DEMAND INSIGHTS</span>
              <h2>Recommended driving zones</h2>
            </div>
            <button
  type="button"
  className="driver-refresh-recommendations-button"
  onClick={() => loadDriverRecommendations(true)}
  disabled={isRecommendationsLoading}
>
  {isRecommendationsLoading ? "Refreshing..." : "Refresh"}
</button>
          </div>

          {isRecommendationsLoading && !driverRecommendations ? (
            <div className="driver-empty-state">
              <h3>Calculating nearby opportunities...</h3>
            </div>
          ) : recommendationsError && !driverRecommendations ? (
            <div className="driver-empty-state">
              <h3>Recommendations temporarily unavailable</h3>
              <p>{recommendationsError}</p>
              <button onClick={() => loadDriverRecommendations(true)}>Try again</button>
            </div>
          ) : driverRecommendations?.best_recommendation ? (
            <>
              <div className="driver-info-grid">
                <div className="driver-info-card">
                  <span>⌖</span>
                  <p>Your current zone</p>
                  <h2>{driverRecommendations.current_zone}</h2>
                  <small>Based on your latest GPS location</small>
                </div>

                <div className="driver-info-card">
                  <span>✦</span>
                  <p>Suggested zone</p>
                  <h2>{driverRecommendations.best_recommendation.zone}</h2>
                  <small>{driverRecommendations.recommendation_message}</small>
                </div>

                <div className="driver-info-card">
                  <span>↗</span>
                  <p>Distance to suggested zone</p>
                  <h2>{Number(driverRecommendations.best_recommendation.distance_km).toFixed(2)} km</h2>
                  <small>Maximum relocation: {driverRecommendations.maximum_relocation_distance_km} km</small>
                </div>
              </div>

              <div className="driver-table-card">
                <div className="driver-section-heading compact">
                  <div>
                    <h2>Other eligible zones</h2>
                    <p>Ranked by predicted passenger demand and distance.</p>
                  </div>
                </div>
                <div className="driver-table-scroll">
                  <table className="driver-data-table">
                    <thead>
                      <tr>
                        <th>Zone</th>
                        <th>Predicted demand</th>
                        <th>Distance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(driverRecommendations.recommendations || []).map((item) => (
                        <tr key={item.zone}>
                          <td>{item.zone}</td>
                          <td>{Number(item.predicted_demand).toFixed(2)}</td>
                          <td>{Number(item.distance_km).toFixed(2)} km</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="driver-fare-note">
                Demand values are model predictions trained on synthetic data; they are estimates, not confirmed passenger requests.
              </p>
            </>
          ) : (
            <div className="driver-empty-state">
              <h3>No eligible zone recommendations right now</h3>
              <p>We'll check again automatically while you remain online.</p>
            </div>
          )}
        </section>
      )}

      {isOnline && (
        <section className="driver-overview-map-card">
          <div className="driver-section-heading compact">
            <div>
              <span className="driver-section-kicker">EXPLORE NEARBY</span>
              <h2>Journey map</h2>
            </div>

            <button
              className="driver-text-link"
              onClick={() => changePage("Journey Map")}
            >
              Expand →
            </button>
          </div>

          <div className="driver-overview-map">
            <ShareWayMap
              role="driver"
              driverLocation={currentCoordinates}
              requests={requests}
              onAcceptRequest={(requestId) =>
                handleRequest(requestId, true)
              }
            />
          </div>
        </section>
      )}
    </>
  );

  // -----------------------------------------
  // JOURNEY MAP PAGE
  // -----------------------------------------

  const renderJourneyMap = () => (
    <section className="driver-page-content">
      <div className="driver-page-intro">
        <span className="driver-section-kicker">LIVE JOURNEY SPACE</span>
        <h2>Your journey map</h2>
        <p>Your browser GPS location is shared while you are online.</p>
      </div>

      <div className="driver-journey-status">
        <div>
          <span className={isOnline ? "status-dot online" : "status-dot"}></span>
          <strong>{isOnline ? "You are online" : "You are offline"}</strong>
          <p>
            {isOnline
              ? "Your current GPS location is being shared."
              : "Go online to become available for rides."}
          </p>
        </div>

        <button
          className="driver-primary-button"
          onClick={handleOnlineToggle}
          disabled={isLocationLoading}
        >
          {isLocationLoading
            ? "Connecting..."
            : isOnline
            ? "Go Offline"
            : "Go Online"}
        </button>
      </div>

      {isOnline ? (
        <div className="driver-map-frame driver-full-map">
          <ShareWayMap
            role="driver"
            driverLocation={currentCoordinates}
            requests={requests}
            onAcceptRequest={(requestId) =>
              handleRequest(requestId, true)
            }
            onLocationSelect={handleJourneyLocationSelect}
          />
        </div>
      ) : (
        <div className="driver-empty-state driver-large-empty">
          <div>🚕</div>
          <h3>You are currently offline</h3>
          <p>
            Go online to view your journey map and nearby passenger requests.
          </p>

          <button
            onClick={handleOnlineToggle}
            disabled={isLocationLoading}
          >
            Go online →
          </button>
        </div>
      )}

      <div className="driver-info-grid">
        <div className="driver-info-card">
          <span>⌖</span>
          <h3>Current location</h3>
          <p>
            {currentCoordinates
              ? `${currentCoordinates.latitude.toFixed(6)}, ${currentCoordinates.longitude.toFixed(6)} (±${Math.round(currentCoordinates.accuracy || 0)} m)`
              : "Go online and allow location permission to see your GPS coordinates."}
          </p>
        </div>

        <div className="driver-info-card">
          <span>↗</span>
          <h3>Route tracking</h3>
          <p>
            Your GPS coordinates are sent to the ShareWay backend while you are online.
          </p>
        </div>

        <div className="driver-info-card">
          <span>♧</span>
          <h3>Passenger stops</h3>
          <p>
            Passenger pickup and drop-off points are handled by the map integration.
          </p>
        </div>
      </div>
    </section>
  );

  // -----------------------------------------
  // RIDE REQUESTS PAGE
  // -----------------------------------------

  const renderRideRequests = () => (
    <section className="driver-page-content">
      <div className="driver-page-intro">
        <span className="driver-section-kicker">PASSENGER CONNECTIONS</span>
        <h2>Available ride requests</h2>
        <p>Review passenger routes and decide which requests to accept.</p>
      </div>

      <div className="driver-request-summary">
        <div>
          <span>New requests</span>
          <strong>{requests.length}</strong>
        </div>

        <div>
          <span>Accepted rides</span>
          <strong>{acceptedRides.length}</strong>
        </div>

        <div>
          <span>Driver status</span>
          <strong>{isOnline ? "Online" : "Offline"}</strong>
        </div>
      </div>

      {!isOnline ? (
        <div className="driver-empty-state driver-large-empty">
          <div>🚕</div>
          <h3>You are currently offline</h3>
          <p>Go online to view and manage available passenger requests.</p>

          <button
            onClick={handleOnlineToggle}
            disabled={isLocationLoading}
          >
            Go online →
          </button>
        </div>
      ) : isRequestsLoading && requests.length === 0 ? (
        <div className="driver-empty-state driver-large-empty">
          <h3>Loading passenger requests...</h3>
        </div>
      ) : requests.length === 0 ? (
        <div className="driver-empty-state driver-large-empty">
          <div>✦</div>
          <h3>No new requests</h3>
          <p>There are no available passenger requests right now.</p>
        </div>
      ) : (
        <div className="driver-all-requests">
          {requests.map(renderRequestCard)}
        </div>
      )}

      {acceptedRides.length > 0 && (
        <div className="driver-accepted-section">
          <div className="driver-section-heading">
            <div>
              <span className="driver-section-kicker">YOUR ACTIVE RIDES</span>
              <h2>Accepted passenger requests</h2>
            </div>
          </div>

          {acceptedRides.map((ride) => {
            const rideId = ride._id;

            return (
              <div className="driver-accepted-item" key={rideId}>
                <div>
                  <strong>{getPassengerName(ride)}</strong>
                  <p>
                    {formatLocation(ride.pickup)} → {formatLocation(ride.destination)}
                  </p>
                  <small>{ride.passenger_count || 1} passenger(s)</small>
                </div>

                <button
                  className="driver-primary-button"
                  onClick={() => handleCompleteRide(rideId)}
                  disabled={processingRequestId === rideId}
                >
                  {processingRequestId === rideId
                    ? "Updating..."
                    : "Complete ride"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  // -----------------------------------------
  // TRIP HISTORY PAGE
  // -----------------------------------------

  const renderTripHistory = () => {
    const completedCount = tripHistory.filter(
      (trip) => trip.statusKey === "completed"
    ).length;
    const rejectedCount = tripHistory.filter(
      (trip) => trip.statusKey === "rejected"
    ).length;
    const cancelledCount = tripHistory.filter(
      (trip) => trip.statusKey === "cancelled_by_passenger"
    ).length;

    const getStatusClass = (statusKey) => {
      if (statusKey === "completed") return "driver-completed-badge";
      if (statusKey === "accepted") return "driver-accepted-badge";
      if (statusKey === "rejected") return "driver-rejected-badge";
      if (statusKey === "cancelled_by_passenger") return "driver-cancelled-badge";
      return "driver-completed-badge";
    };

    return (
      <section className="driver-page-content">
        <div className="driver-page-intro">
          <span className="driver-section-kicker">YOUR RIDE ACTIVITY</span>
          <h2>Trip history</h2>
          <p>Review completed rides, rejected requests, and passenger cancellations.</p>
        </div>

        <div className="driver-request-summary">
          <div>
            <span>Completed trips</span>
            <strong>{completedCount}</strong>
          </div>

          <div>
            <span>Rejected requests</span>
            <strong>{rejectedCount}</strong>
          </div>

          <div>
            <span>Passenger cancellations</span>
            <strong>{cancelledCount}</strong>
          </div>
        </div>

        <div className="driver-table-card">
          <div className="driver-section-heading compact">
            <div>
              <span className="driver-section-kicker">YOUR ACTUAL ACTIVITY</span>
              <h2>All ride activity</h2>
            </div>

            <span className="driver-request-count">
              {tripHistory.length} RECORDS
            </span>
          </div>

          {isHistoryLoading ? (
            <div className="driver-empty-state">
              <h3>Loading trip history...</h3>
            </div>
          ) : tripHistory.length === 0 ? (
            <div className="driver-empty-state">
              <div>◷</div>
              <h3>No ride activity yet</h3>
              <p>Completed rides, rejected requests, and passenger cancellations will appear here.</p>
            </div>
          ) : (
            <div className="driver-table-scroll">
              <table className="driver-data-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Passenger</th>
                    <th>Route</th>
                    <th>Date</th>
                    <th>Distance</th>
                    <th>Fare</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {tripHistory.map((trip) => (
                    <tr key={trip.id}>
                      <td>{trip.id}</td>
                      <td>{trip.passenger}</td>
                      <td>{trip.route}</td>
                      <td>{trip.date}</td>
                      <td>{trip.distance}</td>
                      <td>₹{trip.fare}</td>
                      <td>
                        <span className={getStatusClass(trip.statusKey)}>
                          {trip.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    );
  };  // -----------------------------------------
  // EARNINGS PAGE
  // -----------------------------------------

  const renderEarnings = () => (
    <section className="driver-page-content">
      <div className="driver-page-intro">
        <span className="driver-section-kicker">YOUR INCOME OVERVIEW</span>
        <h2>Earnings dashboard</h2>
        <p>Track your earnings and driving activity.</p>
      </div>

      <div className="driver-earnings-tabs">
        {["Today", "Weekly", "Monthly"].map((period) => (
          <button
            key={period}
            className={earningsPeriod === period ? "selected" : ""}
            onClick={() => setEarningsPeriod(period)}
          >
            {period}
          </button>
        ))}
      </div>

      <div className="driver-earnings-highlight">
        <div>
          <span>TOTAL EARNINGS · {earningsPeriod.toUpperCase()}</span>
          <h1>{currentEarnings.amount}</h1>
          <p>Illustrative earnings, not actual payment data.</p>
        </div>
        <div className="driver-earnings-symbol">₹</div>
      </div>

      <div className="driver-earnings-stats">
        <div className="driver-info-card">
          <span>⌖</span>
          <p>Completed rides</p>
          <h2>{currentEarnings.rides}</h2>
        </div>

        <div className="driver-info-card">
          <span>◷</span>
          <p>Online time</p>
          <h2>{currentEarnings.hours}</h2>
        </div>

        <div className="driver-info-card">
          <span>₹</span>
          <p>Average per ride</p>
          <h2>{currentEarnings.average}</h2>
        </div>
      </div>

      <div className="driver-chart-card">
        <div className="driver-section-heading compact">
          <div>
            <span className="driver-section-kicker">EARNINGS ACTIVITY</span>
            <h2>{earningsPeriod} performance</h2>
          </div>
          <span className="driver-request-count">DEMO CHART</span>
        </div>

        <div className="driver-bar-chart">
          {currentEarnings.chart.map((value, index) => (
            <div className="driver-chart-column" key={index}>
              <div className="driver-bar-track">
                <div
                  className="driver-bar"
                  style={{ height: `${value}%` }}
                  title={`${value}% activity`}
                ></div>
              </div>
              <span>{currentEarnings.labels[index]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="driver-info-card driver-fare-note">
        <span>ⓘ</span>
        <div>
          <h3>How ShareWay fares work</h3>
          <p>
            Each passenger's fare is calculated according to their own road distance,
            rather than dividing the total fare equally. Actual earnings will be shown
            after payment integration.
          </p>
        </div>
      </div>
    </section>
  );

  // -----------------------------------------
  // VEHICLE SETTINGS PAGE
  // -----------------------------------------

  const renderVehicleSettings = () => (
    <section className="driver-page-content">
      <div className="driver-page-intro">
        <span className="driver-section-kicker">YOUR RIDE PARTNER PROFILE</span>
        <h2>Vehicle settings</h2>
        <p>View and update your registered vehicle information.</p>
      </div>

      <div className="driver-vehicle-layout">
        <div className="driver-vehicle-preview">
          <div className="vehicle-illustration large">🚕</div>
          <span className="driver-section-kicker">REGISTERED VEHICLE</span>
          <h2>{vehicle.model}</h2>
          <p>{vehicle.number}</p>
          <div className="driver-vehicle-tag">{vehicle.type}</div>
        </div>

        <form className="driver-form-card" onSubmit={handleSaveVehicle}>
          <h2>Vehicle information</h2>
          <p>Update your vehicle details below.</p>

          <label>Vehicle type</label>
          <select
            value={vehicle.type}
            onChange={(event) => {
              const selectedType = event.target.value;

              setVehicle({
                ...vehicle,
                type: selectedType,
                capacity: selectedType === "Auto Rickshaw" ? 3 : 4,
              });
            }}
          >
            <option>Auto Rickshaw</option>
            <option>Taxi</option>
          </select>

          <label>Vehicle model</label>
          <input
            value={vehicle.model}
            onChange={(event) =>
              setVehicle({ ...vehicle, model: event.target.value })
            }
            required
          />

          <label>Registration number</label>
          <input
            value={vehicle.number}
            onChange={(event) =>
              setVehicle({ ...vehicle, number: event.target.value })
            }
            required
          />

          <button type="submit" className="driver-primary-button">
            Save vehicle details →
          </button>
        </form>
      </div>
    </section>
  );

  // -----------------------------------------
  // PROFILE AND SETTINGS PAGE
  // -----------------------------------------

  const renderProfileSettings = () => (
    <section className="driver-page-content">
      <div className="driver-page-intro">
        <span className="driver-section-kicker">YOUR ACCOUNT</span>
        <h2>Profile & settings</h2>
        <p>Manage your personal details and dashboard preferences.</p>
      </div>

      <div className="driver-profile-layout">
        <div className="driver-profile-preview">
          <div className="driver-profile-large-avatar">
            {profile.name.charAt(0).toUpperCase()}
          </div>
          <h2>{profile.name}</h2>
          <p>ShareWay ride partner</p>
          <span>Driver account</span>
        </div>

        <form className="driver-form-card" onSubmit={handleSaveProfile}>
          <h2>Personal information</h2>
          <p>Update the details displayed on your profile.</p>

          <label>Full name</label>
          <input
            value={profile.name}
            onChange={(event) =>
              setProfile({ ...profile, name: event.target.value })
            }
            required
          />

          <label>Email address</label>
          <input
            type="email"
            value={profile.email}
            onChange={(event) =>
              setProfile({ ...profile, email: event.target.value })
            }
            required
          />

          <label>Mobile number</label>
          <input
            value={profile.mobile}
            onChange={(event) =>
              setProfile({ ...profile, mobile: event.target.value })
            }
            required
          />

          <button type="submit" className="driver-primary-button">
            Save profile →
          </button>
        </form>
      </div>

      <div className="driver-settings-layout">
        <div className="driver-form-card driver-password-card">
          <h2>Change Password</h2>
          <p>Update your password to keep your account secure.</p>

          <form onSubmit={handleChangePassword}>
            <label>Current Password</label>
            <input
              type="password"
              placeholder="Enter current password"
              value={passwordData.currentPassword}
              onChange={(event) =>
                setPasswordData({
                  ...passwordData,
                  currentPassword: event.target.value,
                })
              }
              required
            />

            <label>New Password</label>
            <input
              type="password"
              placeholder="Enter new password"
              value={passwordData.newPassword}
              onChange={(event) =>
                setPasswordData({
                  ...passwordData,
                  newPassword: event.target.value,
                })
              }
              minLength={8}
              required
            />

            <label>Confirm New Password</label>
            <input
              type="password"
              placeholder="Confirm new password"
              value={passwordData.confirmPassword}
              onChange={(event) =>
                setPasswordData({
                  ...passwordData,
                  confirmPassword: event.target.value,
                })
              }
              minLength={8}
              required
            />

            <button type="submit" className="driver-primary-button">
              Update Password →
            </button>
          </form>
        </div>

        <div className="driver-settings-side">
          <div className="driver-settings-card">
            <div>
              <span className="driver-settings-icon">♧</span>
              <div>
                <h3>Notifications</h3>
                <p>Receive updates about new ride requests.</p>
              </div>
            </div>

            <button
              type="button"
              className={notificationsEnabled ? "driver-toggle enabled" : "driver-toggle"}
              onClick={() => setNotificationsEnabled((previous) => !previous)}
              aria-label="Toggle notifications"
              aria-pressed={notificationsEnabled}
            >
              <span></span>
            </button>
          </div>

          <div className="driver-settings-card">
            <div>
              <span className="driver-settings-icon">↪</span>
              <div>
                <h3>Log out</h3>
                <p>Leave your current ShareWay driver session.</p>
              </div>
            </div>

            <button
              className="driver-secondary-button"
              onClick={handleLogout}
            >
              Log out
            </button>
          </div>
        </div>
      </div>
    </section>
  );

  // -----------------------------------------
  // LOGOUT HANDLER
  // -----------------------------------------

  const handleLogout = async () => {
    if (isLocationLoading) return;

    if (isOnline) {
      const wentOffline = await handleGoOffline();
      if (!wentOffline) return;
    }

    navigate("/login");
  };

  // -----------------------------------------
  // ACTIVE PAGE ROUTING
  // -----------------------------------------

  const renderActivePage = () => {
    switch (activeMenu) {
      case "Journey Map":
        return renderJourneyMap();

      case "Ride Requests":
        return renderRideRequests();

      case "Trip History":
        return renderTripHistory();

      case "Earnings":
        return renderEarnings();

      case "Vehicle Settings":
        return renderVehicleSettings();

      case "Profile & Settings":
        return renderProfileSettings();

      default:
        return renderOverview();
    }
  };

  // -----------------------------------------
  // MAIN DASHBOARD UI
  // -----------------------------------------

  return (
    <div className="driver-dashboard">
      <aside className="driver-sidebar">
        <div className="driver-brand">
          <div className="driver-brand-icon">S</div>
          <span>
            Share<span>Way</span>
          </span>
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
              onClick={() => changePage(item.name)}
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
            onClick={handleLogout}
            disabled={isLocationLoading}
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

        {notice && (
          <div className="driver-notice">
            {notice}
            <button
              className="driver-notice-close"
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}

        {renderActivePage()}

        <footer className="driver-footer">
          <span>© 2026 ShareWay</span>
          <span>Drive smarter. Travel together.</span>
        </footer>
      </main>
    </div>
  );
}

export default DriverDashboard;
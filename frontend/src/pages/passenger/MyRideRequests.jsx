
import { useState } from "react";
import {
  Clock,
  CheckCircle2,
  CarFront,
  MapPin,
  Users,
  Phone,
  CalendarClock,
  ShieldCheck,
  UserRound,
  LocateFixed,
  Timer,
  Route,
  ArrowLeft,
  ArrowRight
} from "lucide-react";

import ShareWayMap from "../../components/ShareWayMap";
import { vehicles } from "../../components/AvailableVehicles/vehicles";
import {
  getRideRequests,
  getSelectedVehicleId
} from "./rideStorage";

import "./PassengerPages.css";
import "../../components/AvailableVehicles/AvailableVehicles.css";

function MyRideRequests() {
  const [savedRequests, setSavedRequests] = useState(getRideRequests);

  const [selectedRequestId, setSelectedRequestId] = useState(null);

  const [selectedVehicleId, setSelectedVehicleId] = useState(
    getSelectedVehicleId
  );

  const selectedVehicle = vehicles.find(
    (vehicle) =>
      String(vehicle.id) === String(selectedVehicleId)
  );

  const [activeTab, setActiveTab] = useState("Available Rides");

  const selectedRequest = savedRequests.find(
    (request) => String(request.id) === String(selectedRequestId)
  );

  const driver = selectedRequest?.driver;
  const isAccepted = selectedRequest?.status === "Accepted";

  const refreshRequests = () => {
    setSavedRequests(getRideRequests());
    setSelectedVehicleId(getSelectedVehicleId());
  };

  return (
    <div className="passenger-page-content ride-requests-page">
      <div className="passenger-page-heading">
        <span className="passenger-section-kicker">
          YOUR RIDE CONNECTION
        </span>

        <h1>My Ride Requests</h1>

        <p>
          View your selected ride and manage your requests.
        </p>
      </div>

      {selectedRequest ? (
        <div className="rr-active-section">
          <button
            type="button"
            className="rr-back-button"
            onClick={() => setSelectedRequestId(null)}
          >
            <ArrowLeft size={17} />
            Back to all requests
          </button>

          <div className="rr-section-heading">
            <div>
              <span className="rr-kicker">
                SELECTED REQUEST
              </span>

              <h2>Your ride details</h2>
            </div>

            <span
              className={`rr-status ${
                isAccepted ? "accepted" : "pending"
              }`}
            >
              {isAccepted ? (
                <CheckCircle2 size={15} />
              ) : (
                <Clock size={15} />
              )}
              {selectedRequest.status || "Pending"}
            </span>
          </div>

          <div className="rr-card">
            <div className="rr-request-time">
              <CalendarClock size={16} />
              <span>
                Requested at {selectedRequest.requestedAt}
              </span>
            </div>

            <div className="rr-route">
              <div className="rr-route-timeline">
                <span className="rr-pickup-dot" />
                <span className="rr-route-line" />
                <span className="rr-destination-dot" />
              </div>

              <div className="rr-route-locations">
                <div className="rr-route-point">
                  <span>PICKUP LOCATION</span>
                  <h3>{selectedRequest.from}</h3>
                </div>

                <div className="rr-route-point">
                  <span>DESTINATION</span>
                  <h3>{selectedRequest.to}</h3>
                </div>
              </div>
            </div>

            <div className="rr-request-info">
              <Users size={17} />
              <span>
                {selectedRequest.passengers} Passengers
              </span>
            </div>

            {selectedRequest.selectedVehicle && (
              <div className="rr-selected-vehicle">
                <div className="rr-subsection-heading">
                  <CarFront size={19} />
                  <h4>Selected vehicle</h4>
                </div>

                <div className="rr-selected-vehicle-details">
                  <div>
                    <h3>
                      {selectedRequest.selectedVehicle.name}
                    </h3>

                    <p>
                      {selectedRequest.selectedVehicle.driver}
                    </p>
                  </div>

                  <strong>
                    ₹{selectedRequest.selectedVehicle.fare}
                  </strong>
                </div>

                <div className="rr-selected-vehicle-info">
                  <span>
                    <Users size={14} />
                    {selectedRequest.selectedVehicle.availableSeats} seats available
                  </span>

                  <span>
                    <Clock size={14} />
                    {selectedRequest.selectedVehicle.arrival} away
                  </span>
                </div>

                <p className="rr-fare-note">
                  Estimated fare · Final fare may vary.
                </p>
              </div>
            )}

            {!isAccepted && (
              <div className="rr-pending-panel">
                <div className="rr-pending-icon">
                  <Clock size={22} />
                </div>

                <div>
                  <h3>
                    No driver has accepted your request yet
                  </h3>

                  <p>
                    Your ride request has been saved. Please wait while
                    a driver reviews it.
                  </p>
                </div>
              </div>
            )}

            {isAccepted && driver && (
              <div className="rr-accepted-section">
                <div className="rr-accepted-heading">
                  <div>
                    <span className="rr-kicker">
                      RIDE CONFIRMED
                    </span>

                    <h3>Your driver has accepted!</h3>
                  </div>

                  <ShieldCheck size={27} />
                </div>

                <div className="rr-driver-card">
                  <div className="rr-driver-avatar">
                    <UserRound size={27} />
                  </div>

                  <div className="rr-driver-details">
                    <h3>{driver.name || "Driver"}</h3>

                    <p>
                      <CarFront size={15} />
                      {driver.vehicle || "Vehicle details unavailable"}
                    </p>

                    <span>
                      {driver.vehicleNumber || "Registration unavailable"}
                    </span>
                  </div>

                  {driver.phone && (
                    <a
                      className="rr-phone-link"
                      href={`tel:${driver.phone}`}
                    >
                      <Phone size={16} />
                      Call
                    </a>
                  )}
                </div>

                <div className="rr-capacity-section">
                  <div className="rr-subsection-heading">
                    <Users size={18} />
                    <h4>Vehicle capacity</h4>
                  </div>

                  <div className="rr-capacity-grid">
                    <div>
                      <strong>{driver.capacity ?? "--"}</strong>
                      <span>Total capacity</span>
                    </div>

                    <div>
                      <strong>{driver.occupiedSeats ?? "--"}</strong>
                      <span>Occupied seats</span>
                    </div>

                    <div>
                      <strong>{driver.availableSeats ?? "--"}</strong>
                      <span>Available seats</span>
                    </div>
                  </div>
                </div>

                <div className="rr-tracking-section">
                  <div className="rr-tracking-heading">
                    <div>
                      <span className="rr-kicker">
                        DRIVER LOCATION
                      </span>

                      <h4>Track your driver</h4>
                    </div>

                    <span className="rr-live-indicator">
                      <span />
                      Location updates
                    </span>
                  </div>

                  {Array.isArray(driver.coordinates) ? (
                    <div className="rr-tracking-map">
                      <ShareWayMap
                        role="tracking"
                        driverLocation={driver.coordinates}
                      />
                    </div>
                  ) : (
                    <div className="rr-tracking-map">
                      <LocateFixed size={32} />
                      <h4>Waiting for driver's location</h4>

                      <p>
                        The driver's position will appear here when
                        location sharing is enabled.
                      </p>
                    </div>
                  )}

                  <div className="rr-tracking-details">
                    <div>
                      <Route size={18} />
                      <span>Distance from pickup</span>

                      <strong>
                        {driver.distance != null
                          ? `${driver.distance} km`
                          : "Waiting for update"}
                      </strong>
                    </div>

                    <div>
                      <Timer size={18} />
                      <span>Estimated arrival</span>

                      <strong>
                        {driver.eta != null
                          ? `${driver.eta} min`
                          : "Waiting for update"}
                      </strong>
                    </div>

                    <div>
                      <MapPin size={18} />
                      <span>Current location</span>

                      <strong>
                        {driver.location || "Not available yet"}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="rr-tabs">
            <button
              type="button"
              className={
                activeTab === "Available Rides" ? "active" : ""
              }
              onClick={() => {
                setActiveTab("Available Rides");
                refreshRequests();
              }}
            >
              Available Rides
            </button>

            <button
              type="button"
              className={
                activeTab === "My Requests" ? "active" : ""
              }
              onClick={() => {
                setActiveTab("My Requests");
                refreshRequests();
              }}
            >
              My Requests ({savedRequests.length})
            </button>
          </div>

          {activeTab === "Available Rides" && (
            <div className="rr-available-section">
              {selectedVehicle ? (
                <div className="av-list">
                  <div className="av-card">
                    <div className="av-card-top">
                      <div className="av-vehicle-icon">
                        <CarFront size={23} />
                      </div>

                      <div className="av-vehicle-name">
                        <h4>{selectedVehicle.name}</h4>
                        <span>{selectedVehicle.driver}</span>
                      </div>
                    </div>

                    <div className="av-details">
                      <div>
                        <Users size={15} />
                        <span>
                          {selectedVehicle.availableSeats} seats
                        </span>
                      </div>

                      <div>
                        <Clock size={15} />
                        <span>{selectedVehicle.arrival}</span>
                      </div>
                    </div>

                    <div className="av-card-bottom">
                      <strong>₹{selectedVehicle.fare}</strong>

                      <button
                        type="button"
                        className="av-selected-button"
                        disabled
                      >
                        <CheckCircle2 size={15} />
                        Selected
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rr-empty">
                  <div className="rr-empty-icon">
                    <CarFront size={38} />
                  </div>

                  <h3>No vehicle selected</h3>

                  <p>
                    Go to Find Ride and select a vehicle. Your selected
                    vehicle will appear here.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "My Requests" && (
            <div className="rr-all-requests">
              <div className="rr-section-heading">
                <div>
                  <span className="rr-kicker">
                    YOUR BOOKINGS
                  </span>

                  <h2>My ride requests</h2>

                  <p>
                    Select a request to view its complete details.
                  </p>
                </div>

                <span className="rr-request-count">
                  {savedRequests.length}{" "}
                  {savedRequests.length === 1 ? "Request" : "Requests"}
                </span>
              </div>

              {savedRequests.length === 0 ? (
                <div className="rr-empty">
                  <div className="rr-empty-icon">
                    <CarFront size={38} />
                  </div>

                  <h3>No ride requests yet</h3>

                  <p>
                    Select a vehicle from Find Ride to create your first request.
                  </p>
                </div>
              ) : (
                <div className="rr-request-list">
                  {savedRequests.slice().reverse().map((request) => (
                    <button
                      type="button"
                      className="rr-request-list-card"
                      key={request.id}
                      onClick={() =>
                        setSelectedRequestId(request.id)
                      }
                    >
                      <div className="rr-request-list-icon">
                        <CarFront size={23} />
                      </div>

                      <div className="rr-request-list-details">
                        <h3>
                          {request.from} → {request.to}
                        </h3>

                        <p>
                          {request.selectedVehicle?.name || "Vehicle"}
                          {" · "}
                          {request.selectedVehicle?.driver || "Driver"}
                        </p>

                        <span>
                          {request.passengers} passengers · {request.requestedAt}
                        </span>

                        <strong>
                          ₹{request.selectedVehicle?.fare ?? "--"}
                        </strong>
                      </div>

                      <div className="rr-request-list-right">
                        <span
                          className={`rr-status ${
                            request.status === "Accepted"
                              ? "accepted"
                              : "pending"
                          }`}
                        >
                          {request.status || "Pending"}
                        </span>

                        <ArrowRight size={19} />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default MyRideRequests;

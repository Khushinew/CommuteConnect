import { useEffect, useState } from "react";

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
  Route
} from "lucide-react";

import ShareWayMap from "../../components/ShareWayMap";

import {
  getActivePassengerRequest
} from "../../services/passengerApi";

import "./PassengerPages.css";


// -----------------------------------------
// FORMAT BACKEND UTC TIMESTAMP INTO IST
// -----------------------------------------

function formatDateTimeIST(dateString) {

  if (!dateString) {
    return "Not available";
  }

  const utcDateString =
    /Z$|[+-]\d{2}:\d{2}$/.test(dateString)
      ? dateString
      : `${dateString}Z`;

  const date = new Date(utcDateString);

  if (isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

}


// -----------------------------------------
// FORMAT BACKEND REQUEST
// -----------------------------------------

function formatBackendRequest(request) {

  if (!request) {
    return null;
  }

  const vehicle = request.selected_vehicle;

  return {

    ...request,

    from: request.pickup,

    to: request.destination,

    passengers: request.passenger_count,

    requestedAt: formatDateTimeIST(
      request.requested_at
    ),

    status:
      request.status?.toLowerCase() === "accepted"
        ? "Accepted"
        : "Pending",

    selectedVehicle: vehicle
      ? {

          id: vehicle.id,

          name: vehicle.name,

          driver: vehicle.driver,

          fare: vehicle.fare,

          arrival: vehicle.arrival,

          availableSeats: vehicle.available_seats

        }
      : null,

    driver: request.driver || null

  };

}


// -----------------------------------------
// MAIN COMPONENT
// -----------------------------------------

function MyRideRequests({ user }) {

  const [selectedRequest, setSelectedRequest] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");


  // -----------------------------------------
  // FETCH REQUEST AUTOMATICALLY EVERY 5 SEC
  // -----------------------------------------

  useEffect(() => {

    let isMounted = true;

    let isFetching = false;


    const loadRequest = async () => {

      if (!user?.shareway_id) {

        if (isMounted) {

          setError(
            "Passenger account information is missing. Please log in again."
          );

          setLoading(false);

        }

        return;

      }


      // Prevent overlapping requests.

      if (isFetching) {
        return;
      }

      isFetching = true;


      try {

        const request =
          await getActivePassengerRequest(
            user.shareway_id
          );


        if (!isMounted) {
          return;
        }


        const formattedRequest =
          formatBackendRequest(request);


        setSelectedRequest(formattedRequest);

        setError("");


      } catch (err) {

        if (isMounted) {

          setError(
            err.message ||
            "Unable to load your ride request."
          );

        }

      } finally {

        isFetching = false;

        if (isMounted) {
          setLoading(false);
        }

      }

    };


    loadRequest();


    const interval = setInterval(
      loadRequest,
      5000
    );


    return () => {

      isMounted = false;

      clearInterval(interval);

    };

  }, [user?.shareway_id]);


  // -----------------------------------------
  // DRIVER INFORMATION
  // -----------------------------------------

  const driver = selectedRequest?.driver;


  const isAccepted =
    selectedRequest?.status?.toLowerCase() === "accepted";


  const hasDriverCoordinates =
    driver?.coordinates &&
    Number.isFinite(
      Number(driver.coordinates.latitude)
    ) &&
    Number.isFinite(
      Number(driver.coordinates.longitude)
    );


  return (

    <div className="passenger-page-content ride-requests-page">


      {/* ---------------------------------
          PAGE HEADING
      --------------------------------- */}

      <div className="passenger-page-heading">

        <span className="passenger-section-kicker">
          YOUR RIDE CONNECTION
        </span>

        <h1>
          My Ride Requests
        </h1>

        <p>
          View your selected ride request and driver details.
        </p>

      </div>


      {/* ---------------------------------
          LOADING
      --------------------------------- */}

      {loading ? (

        <div className="rr-empty">

          <div className="rr-empty-icon">
            <Clock size={38} />
          </div>

          <h3>
            Loading your ride request...
          </h3>

          <p>
            Please wait while we retrieve your request.
          </p>

        </div>


      ) : error ? (


        /* ---------------------------------
           ERROR
        --------------------------------- */

        <div className="rr-empty">

          <div className="rr-empty-icon">
            <CarFront size={38} />
          </div>

          <h3>
            Unable to load your request
          </h3>

          <p>
            {error}
          </p>

        </div>


      ) : !selectedRequest ? (


        /* ---------------------------------
           NO ACTIVE REQUEST
        --------------------------------- */

        <div className="rr-empty">

          <div className="rr-empty-icon">
            <CarFront size={38} />
          </div>

          <h3>
            No active ride request found
          </h3>

          <p>
            Go to Find Ride and select a vehicle to create your ride request.
          </p>

        </div>


      ) : (


        /* ---------------------------------
           ACTIVE REQUEST
        --------------------------------- */

        <div className="rr-active-section">


          <div className="rr-section-heading">

            <div>

              <span className="rr-kicker">
                YOUR SELECTED REQUEST
              </span>

              <h2>
                Your ride details
              </h2>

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

              {selectedRequest.status}

            </span>

          </div>


          <div className="rr-card">


            {/* ---------------------------------
                REQUEST TIME
            --------------------------------- */}

            <div className="rr-request-time">

              <CalendarClock size={16} />

              <span>
                Requested at {selectedRequest.requestedAt}
              </span>

            </div>


            {/* ---------------------------------
                ROUTE
            --------------------------------- */}

            <div className="rr-route">

              <div className="rr-route-timeline">

                <span className="rr-pickup-dot" />

                <span className="rr-route-line" />

                <span className="rr-destination-dot" />

              </div>


              <div className="rr-route-locations">

                <div className="rr-route-point">

                  <span>
                    PICKUP LOCATION
                  </span>

                  <h3>
                    {selectedRequest.from}
                  </h3>

                </div>


                <div className="rr-route-point">

                  <span>
                    DESTINATION
                  </span>

                  <h3>
                    {selectedRequest.to}
                  </h3>

                </div>

              </div>

            </div>


            {/* ---------------------------------
                PASSENGER COUNT
            --------------------------------- */}

            <div className="rr-request-info">

              <Users size={17} />

              <span>
                {selectedRequest.passengers} Passengers
              </span>

            </div>


            {/* ---------------------------------
                SELECTED VEHICLE
            --------------------------------- */}

            {selectedRequest.selectedVehicle && (

              <div className="rr-selected-vehicle">

                <div className="rr-subsection-heading">

                  <CarFront size={19} />

                  <h4>
                    Selected vehicle
                  </h4>

                </div>


                <div className="rr-selected-vehicle-details">

                  <div>

                    <h3>
                      {selectedRequest.selectedVehicle.name}
                    </h3>

                    <p>
                      {selectedRequest.selectedVehicle.driver ||
                        "Driver not assigned"}
                    </p>

                  </div>


                  <strong>
                    ₹{selectedRequest.selectedVehicle.fare ?? "--"}
                  </strong>

                </div>


                <div className="rr-selected-vehicle-info">

                  <span>

                    <Users size={14} />

                    {selectedRequest.selectedVehicle.availableSeats ?? "--"}
                    {" "}seats available

                  </span>


                  <span>

                    <Clock size={14} />

                    {selectedRequest.selectedVehicle.arrival ||
                      "Arrival unavailable"} away

                  </span>

                </div>


                <p className="rr-fare-note">
                  Estimated fare · Final fare may vary.
                </p>

              </div>

            )}


            {/* ---------------------------------
                DRIVER INFORMATION
            --------------------------------- */}

            <div className="rr-driver-details-section">


              <div className="rr-section-heading">

                <div>

                  <span className="rr-kicker">
                    DRIVER INFORMATION
                  </span>

                  <h2>
                    Driver details
                  </h2>

                </div>


                {isAccepted && driver && (
                  <ShieldCheck size={27} />
                )}

              </div>


              {/* PENDING */}

              {!isAccepted && (

                <div className="rr-pending-panel">

                  <div className="rr-pending-icon">
                    <Clock size={22} />
                  </div>

                  <div>

                    <h3>
                      Waiting for driver acceptance
                    </h3>

                    <p>
                      Your ride request has been saved.
                      The selected driver will receive your request.
                      Driver details will appear here once the driver accepts.
                    </p>

                  </div>

                </div>

              )}


              {/* ACCEPTED BUT DRIVER NOT FOUND */}

              {isAccepted && !driver && (

                <div className="rr-pending-panel">

                  <div className="rr-pending-icon">
                    <Clock size={22} />
                  </div>

                  <div>

                    <h3>
                      Your request has been accepted
                    </h3>

                    <p>
                      Waiting for the driver's information to become available.
                    </p>

                  </div>

                </div>

              )}


              {/* ---------------------------------
                  ACCEPTED DRIVER
              --------------------------------- */}

              {isAccepted && driver && (

                <div className="rr-accepted-section">


                  <div className="rr-accepted-heading">

                    <div>

                      <span className="rr-kicker">
                        RIDE CONFIRMED
                      </span>

                      <h3>
                        Your driver has accepted!
                      </h3>

                    </div>

                    <ShieldCheck size={27} />

                  </div>


                  {/* DRIVER CARD */}

                  <div className="rr-driver-card">

                    <div className="rr-driver-avatar">
                      <UserRound size={27} />
                    </div>


                    <div className="rr-driver-details">

                      <h3>
                        {driver.name || "Driver"}
                      </h3>


                      <p>

                        <CarFront size={15} />

                        {driver.vehicle ||
                          "Vehicle details unavailable"}

                      </p>


                      <span>
                        {driver.vehicleNumber ||
                          "Registration unavailable"}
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


                  {/* VEHICLE CAPACITY */}

                  <div className="rr-capacity-section">

                    <div className="rr-subsection-heading">

                      <Users size={18} />

                      <h4>
                        Vehicle capacity
                      </h4>

                    </div>


                    <div className="rr-capacity-grid">


                      <div>

                        <strong>
                          {driver.capacity ?? "--"}
                        </strong>

                        <span>
                          Total capacity
                        </span>

                      </div>


                      <div>

                        <strong>
                          {driver.occupiedSeats ?? "--"}
                        </strong>

                        <span>
                          Occupied seats
                        </span>

                      </div>


                      <div>

                        <strong>
                          {driver.availableSeats ?? "--"}
                        </strong>

                        <span>
                          Available seats
                        </span>

                      </div>


                    </div>

                  </div>


                  {/* ---------------------------------
                      LIVE TRACKING
                  --------------------------------- */}

                  <div className="rr-tracking-section">


                    <div className="rr-tracking-heading">

                      <div>

                        <span className="rr-kicker">
                          DRIVER LOCATION
                        </span>

                        <h4>
                          Track your driver
                        </h4>

                      </div>


                      <span className="rr-live-indicator">

                        <span />

                        Location updates

                      </span>

                    </div>


                    {hasDriverCoordinates ? (

                      <div className="rr-tracking-map">

                        <ShareWayMap

                          role="tracking"

                          driverLocation={{
                            latitude: Number(
                              driver.coordinates.latitude
                            ),

                            longitude: Number(
                              driver.coordinates.longitude
                            ),

                            accuracy: Number(
                              driver.coordinates.accuracy
                            ) || 0
                          }}

                        />

                      </div>

                    ) : (

                      <div className="rr-tracking-map">

                        <LocateFixed size={32} />

                        <h4>
                          Waiting for driver's location
                        </h4>

                        <p>
                          The driver's position will appear here
                          when location sharing is enabled.
                        </p>

                      </div>

                    )}


                    {/* TRACKING DETAILS */}

                    <div className="rr-tracking-details">


                      <div>

                        <Route size={18} />

                        <span>
                          Distance from pickup
                        </span>

                        <strong>
                          {driver.distance != null
                            ? `${driver.distance} km`
                            : "Waiting for update"}
                        </strong>

                      </div>


                      <div>

                        <Timer size={18} />

                        <span>
                          Estimated arrival
                        </span>

                        <strong>
                          {driver.eta != null
                            ? `${driver.eta} min`
                            : "Waiting for update"}
                        </strong>

                      </div>


                      <div>

                        <MapPin size={18} />

                        <span>
                          Current location
                        </span>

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

        </div>

      )}

    </div>

  );

}

export default MyRideRequests;
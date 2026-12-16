import { useEffect } from "react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  useMap,
  useMapEvents
} from "react-leaflet";

import L from "leaflet";

import "leaflet/dist/leaflet.css";


const DEFAULT_CENTER = [22.3072, 73.1812];


// -----------------------------------------
// DRIVER MARKER
// -----------------------------------------

const driverIcon = L.divIcon({
  className: "shareway-driver-icon",

  html: `
    <div style="
      width: 22px;
      height: 22px;
      background: #f97316;
      border: 4px solid white;
      border-radius: 50%;
      box-shadow: 0 2px 12px rgba(0,0,0,0.4);
    "></div>
  `,

  iconSize: [30, 30],
  iconAnchor: [15, 15]
});


// -----------------------------------------
// MAP UPDATER
// -----------------------------------------

function MapUpdater({ driverLocation }) {

  const map = useMap();

  useEffect(() => {

    if (!driverLocation) return;

    const latitude = Number(
      driverLocation.latitude
    );

    const longitude = Number(
      driverLocation.longitude
    );

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      return;
    }

    map.flyTo(
      [latitude, longitude],
      16,
      {
        animate: true,
        duration: 1.2
      }
    );

  }, [
    driverLocation?.latitude,
    driverLocation?.longitude,
    map
  ]);

  return null;
}


// -----------------------------------------
// MAP CLICK HANDLER
// -----------------------------------------

function MapClickHandler({ onLocationSelect }) {

  useMapEvents({

    click(event) {

      if (onLocationSelect) {

        onLocationSelect({
          latitude: event.latlng.lat,
          longitude: event.latlng.lng
        });

      }

    }

  });

  return null;
}


// -----------------------------------------
// MAIN SHAREWAY MAP
// -----------------------------------------

function ShareWayMap({
  role = "driver",
  driverLocation = null,
  requests = [],
  onAcceptRequest,
  onLocationSelect
}) {

  const latitude = driverLocation
    ? Number(driverLocation.latitude)
    : null;

  const longitude = driverLocation
    ? Number(driverLocation.longitude)
    : null;

  const hasLiveLocation =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const accuracy =
    Number(driverLocation?.accuracy) || 0;


  return (

    <div
      style={{
        width: "100%",
        height: "100%",
        minHeight: "400px",
        position: "relative",
        borderRadius: "16px",
        overflow: "hidden"
      }}
    >

      <MapContainer

        center={
          hasLiveLocation
            ? [latitude, longitude]
            : DEFAULT_CENTER
        }

        zoom={hasLiveLocation ? 16 : 14}

        scrollWheelZoom={true}

        style={{
          width: "100%",
          height: "100%",
          minHeight: "400px"
        }}

      >

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />


        <MapUpdater
          driverLocation={driverLocation}
        />


        <MapClickHandler
          onLocationSelect={onLocationSelect}
        />


        {/* ---------------------------------
            DRIVER AND PASSENGER TRACKING
        --------------------------------- */}

        {(role === "driver" || role === "tracking") &&
          hasLiveLocation && (

            <>

              <Marker
                position={[
                  latitude,
                  longitude
                ]}
                icon={driverIcon}
              >

                <Popup>

                  <strong>
                    {role === "tracking"
                      ? "Driver's live location"
                      : "Your live location"}
                  </strong>

                  <br />

                  Latitude: {latitude.toFixed(6)}

                  <br />

                  Longitude: {longitude.toFixed(6)}

                  <br />

                  {accuracy > 0 && (
                    <>
                      Accuracy: approximately{" "}
                      {Math.round(accuracy)} metres
                    </>
                  )}

                </Popup>

              </Marker>


              {accuracy > 0 && (

                <Circle
                  center={[
                    latitude,
                    longitude
                  ]}
                  radius={accuracy}
                  pathOptions={{
                    color: "#f97316",
                    fillColor: "#fb923c",
                    fillOpacity: 0.12,
                    weight: 2
                  }}
                />

              )}

            </>

          )}


        {/* ---------------------------------
            PASSENGER REQUEST MARKERS
        --------------------------------- */}

        {Array.isArray(requests) &&

          requests.map((request, index) => {

            const requestLat = Number(
              request.latitude ??
              request.pickup_latitude ??
              request.pickupLocation?.latitude ??
              request.pickup?.lat
            );

            const requestLng = Number(
              request.longitude ??
              request.pickup_longitude ??
              request.pickupLocation?.longitude ??
              request.pickup?.lng
            );


            if (
              !Number.isFinite(requestLat) ||
              !Number.isFinite(requestLng)
            ) {
              return null;
            }


            return (

              <Marker
                key={request._id || request.id || index}
                position={[
                  requestLat,
                  requestLng
                ]}
              >

                <Popup>

                  <strong>
                    Passenger Request
                  </strong>

                  <br />

                  {request.passenger_name ||
                    request.name ||
                    "Passenger"}

                  <br />

                  {request.pickup ||
                    request.pickup_location ||
                    ""}


                  {onAcceptRequest && (

                    <div style={{ marginTop: "8px" }}>

                      <button
                        onClick={() =>
                          onAcceptRequest(
                            request._id || request.id
                          )
                        }
                      >
                        Accept Request
                      </button>

                    </div>

                  )}

                </Popup>

              </Marker>

            );

          })

        }

      </MapContainer>


      {/* ---------------------------------
          GPS STATUS
      --------------------------------- */}

      <div

        style={{
          position: "absolute",
          top: "14px",
          left: "14px",
          zIndex: 1000,
          background: "white",
          padding: "9px 13px",
          borderRadius: "9px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.18)",
          fontSize: "13px",
          fontWeight: 600,
          color: hasLiveLocation
            ? "#15803d"
            : "#b45309"
        }}

      >

        {hasLiveLocation
          ? "● Live GPS location"
          : "● Waiting for GPS"}

      </div>

    </div>

  );

}

export default ShareWayMap;
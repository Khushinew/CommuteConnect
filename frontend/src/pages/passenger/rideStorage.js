
const REQUESTS_KEY = "shareway_ride_requests";
const ACTIVE_VEHICLE_KEY = "shareway_active_selected_vehicle";

const REQUESTS_UPDATED_EVENT = "shareway-ride-requests-updated";

export function getRideRequests() {
  try {
    const saved = localStorage.getItem(REQUESTS_KEY);
    const requests = saved ? JSON.parse(saved) : [];

    return Array.isArray(requests) ? requests : [];
  } catch (error) {
    console.error("Error loading ride requests:", error);
    return [];
  }
}

export function saveRideRequests(requests) {
  try {
    localStorage.setItem(
      REQUESTS_KEY,
      JSON.stringify(requests)
    );

    window.dispatchEvent(
      new Event(REQUESTS_UPDATED_EVENT)
    );
  } catch (error) {
    console.error("Error saving ride requests:", error);
  }
}

export function getSelectedVehicleId() {
  const activeId = localStorage.getItem(ACTIVE_VEHICLE_KEY);

  if (activeId) {
    return activeId;
  }

  const requests = getRideRequests();
  const latestRequest = requests[requests.length - 1];

  if (latestRequest?.selectedVehicle?.id != null) {
    return String(latestRequest.selectedVehicle.id);
  }

  return null;
}

export function getSelectedVehicleIds() {
  const selectedId = getSelectedVehicleId();

  return selectedId ? [selectedId] : [];
}

export function selectRide(vehicle, rideDetails) {
  if (!vehicle || vehicle.id == null) {
    return getRideRequests();
  }

  const vehicleId = String(vehicle.id);

  localStorage.setItem(ACTIVE_VEHICLE_KEY, vehicleId);

  const newRequest = {
    id: Date.now(),
    from: rideDetails.from,
    to: rideDetails.to,
    passengers: Number(rideDetails.passengers),
    requestedAt: new Date().toLocaleString(),
    status: "Pending",
    driver: null,

    selectedVehicle: {
      id: vehicleId,
      name: vehicle.name,
      driver: vehicle.driver || null,
      fare: Number(vehicle.fare) || 0,
      arrival: vehicle.arrival || null,
      availableSeats: Number(vehicle.availableSeats) || 0
    }
  };

  saveRideRequests([newRequest]);

  return [newRequest];
}

export function getRequestsUpdatedEvent() {
  return REQUESTS_UPDATED_EVENT;
}

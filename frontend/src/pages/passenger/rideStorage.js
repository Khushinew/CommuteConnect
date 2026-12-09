
const REQUESTS_KEY = "shareway_ride_requests";
const ACTIVE_VEHICLE_KEY = "shareway_active_selected_vehicle";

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
    localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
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

  const requests = getRideRequests();

  const existingRequest = requests.find((request) => {
    return (
      String(request.selectedVehicle?.id) === vehicleId &&
      request.from === rideDetails.from &&
      request.to === rideDetails.to &&
      request.status !== "Cancelled"
    );
  });

  if (existingRequest) {
    return requests;
  }

  const newRequest = {
    id: Date.now(),
    from: rideDetails.from,
    to: rideDetails.to,
    passengers: Number(rideDetails.passengers),
    requestedAt: new Date().toLocaleString(),
    status: "Pending",
    driver: null,
    selectedVehicle: {
      id: vehicle.id,
      name: vehicle.name,
      driver: vehicle.driver,
      fare: vehicle.fare,
      arrival: vehicle.arrival,
      availableSeats: vehicle.availableSeats
    }
  };

  const updatedRequests = [...requests, newRequest];

  saveRideRequests(updatedRequests);

  return updatedRequests;
}

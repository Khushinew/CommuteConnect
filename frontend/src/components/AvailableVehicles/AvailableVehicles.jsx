
import {
  CarFront,
  Users,
  MapPin,
  ChevronRight
} from "lucide-react";

import "./AvailableVehicles.css";

function AvailableVehicles({
  vehicles = [],
  onSelectVehicle,
  onViewAll,
  selectedVehicleId,
  passengers = 1,
  loading = false,
  searched = false
}) {
  const eligibleVehicles = vehicles.filter(
    (vehicle) =>
      Number(vehicle.availableSeats ?? vehicle.available_seats) >=
      Number(passengers)
  );

  const selectedVehicleIsEligible = eligibleVehicles.some(
    (vehicle) =>
      String(vehicle.id) === String(selectedVehicleId)
  );

  const visibleVehicles = selectedVehicleIsEligible
    ? eligibleVehicles.filter(
        (vehicle) =>
          String(vehicle.id) === String(selectedVehicleId)
      )
    : eligibleVehicles;

  return (
    <div className="available-vehicles">
      <div className="av-heading">
        <div>
          <span>LIVE DRIVER SEARCH</span>
          <h3>Nearby drivers</h3>
        </div>

        <button
          type="button"
          className="av-arrow-button"
          onClick={onViewAll}
          aria-label="View all ride requests"
        >
          <ChevronRight size={22} />
        </button>
      </div>

      <div className="av-list">
        {loading && (
          <div className="av-no-rides">
            <p>Finding nearby drivers...</p>
            <span>
              Checking online drivers within 5 km of your pickup.
            </span>
          </div>
        )}

        {!loading &&
          visibleVehicles.map((vehicle) => {
            const isSelected =
              String(selectedVehicleId) === String(vehicle.id);

            const seats = Number(
              vehicle.availableSeats ?? vehicle.available_seats ?? 0
            );

            return (
              <div className="av-card" key={vehicle.id}>
                <div className="av-card-top">
                  <div className="av-vehicle-icon">
                    <CarFront size={23} />
                  </div>

                  <div className="av-vehicle-name">
                    <h4>{vehicle.name || vehicle.vehicle_type || "Vehicle"}</h4>
                    <span>{vehicle.driver || "Driver"}</span>
                  </div>
                </div>

                <div className="av-details">
                  <div>
                    <Users size={15} />
                    <span>{seats} seats available</span>
                  </div>

                  <div>
                    <MapPin size={15} />
                    <span>
                      {Number(vehicle.distance_km || 0).toFixed(2)} km away
                    </span>
                  </div>
                </div>

                <div className="av-card-bottom">
                  <strong>{vehicle.vehicle_number || "Vehicle details"}</strong>

                  <button
                    type="button"
                    className={isSelected ? "av-selected-button" : ""}
                    onClick={() => onSelectVehicle(vehicle)}
                    disabled={isSelected}
                  >
                    {isSelected ? "Selected" : "Select"}
                  </button>
                </div>
              </div>
            );
          })}

        {!loading && searched && visibleVehicles.length === 0 && (
          <div className="av-no-rides">
            <p>No nearby drivers available.</p>
            <span>
              No online drivers with enough seats were found within 5 km.
              Please try again later.
            </span>
          </div>
        )}

        {!loading && !searched && (
          <div className="av-no-rides">
            <p>Ready to find your ride?</p>
            <span>
              Search matching rides to see available drivers.
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        className="av-view-all"
        onClick={onViewAll}
      >
        View my ride requests
        <ChevronRight size={19} />
      </button>

      <p className="av-note">
        Live driver availability
      </p>
    </div>
  );
}

export default AvailableVehicles;

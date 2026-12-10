
import {
  CarFront,
  Users,
  Clock,
  ChevronRight
} from "lucide-react";

import { vehicles } from "./vehicles";
import "./AvailableVehicles.css";

function AvailableVehicles({
  onSelectVehicle,
  onViewAll,
  selectedVehicleId,
  passengers = 1
}) {
  const eligibleVehicles = vehicles.filter(
    (vehicle) =>
      Number(vehicle.availableSeats) >= Number(passengers)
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
          <span>AVAILABLE RIDES</span>
          <h3>Nearby vehicles</h3>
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
        {visibleVehicles.map((vehicle) => {
          const isSelected =
            String(selectedVehicleId) === String(vehicle.id);

          return (
            <div className="av-card" key={vehicle.id}>
              <div className="av-card-top">
                <div className="av-vehicle-icon">
                  <CarFront size={23} />
                </div>

                <div className="av-vehicle-name">
                  <h4>{vehicle.name}</h4>
                  <span>{vehicle.driver}</span>
                </div>
              </div>

              <div className="av-details">
                <div>
                  <Users size={15} />
                  <span>{vehicle.availableSeats} seats</span>
                </div>

                <div>
                  <Clock size={15} />
                  <span>{vehicle.arrival}</span>
                </div>
              </div>

              <div className="av-card-bottom">
                <strong>₹{vehicle.fare}</strong>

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

        {visibleVehicles.length === 0 && (
          <div className="av-no-rides">
            <p>
              No vehicles available for {passengers}{" "}
              {Number(passengers) === 1 ? "passenger" : "passengers"}.
            </p>
            <span>
              Try another passenger count or check again later.
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        className="av-view-all"
        onClick={onViewAll}
      >
        View all ride requests
        <ChevronRight size={19} />
      </button>

      <p className="av-note">
        Demo vehicle availability
      </p>
    </div>
  );
}

export default AvailableVehicles;

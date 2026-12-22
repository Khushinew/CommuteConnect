
from demand.zones import ZONE_COORDINATES
from demand.distance_utils import calculate_distance_km


def get_nearest_zones(driver_coordinates):

    distances = []

    for zone, zone_coordinates in ZONE_COORDINATES.items():

        distance = calculate_distance_km(
            driver_coordinates,
            zone_coordinates
        )

        distances.append({
            "zone": zone,
            "distance_km": distance
        })

    # Sort zones from nearest to farthest.
    distances.sort(
        key=lambda item: item["distance_km"]
    )

    return distances


if __name__ == "__main__":

    # Example driver location: Akota.
    driver_location = ZONE_COORDINATES["Akota"]

    nearest_zones = get_nearest_zones(driver_location)

    print("\nZones sorted by distance:\n")

    for item in nearest_zones:
        print(
            f'{item["zone"]}: '
            f'{item["distance_km"]} km'
        )

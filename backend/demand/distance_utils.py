
import math

from demand.zones import ZONE_COORDINATES


def calculate_distance_km(point1, point2):
    """
    Calculate straight-line distance between two
    geographical coordinates using the Haversine formula.

    Coordinates format: (latitude, longitude)
    """

    lat1, lon1 = point1
    lat2, lon2 = point2

    # Convert degrees into radians.
    lat1 = math.radians(lat1)
    lon1 = math.radians(lon1)

    lat2 = math.radians(lat2)
    lon2 = math.radians(lon2)

    # Difference between coordinates.
    delta_lat = lat2 - lat1
    delta_lon = lon2 - lon1

    # Haversine formula.
    a = (
        math.sin(delta_lat / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(delta_lon / 2) ** 2
    )

    c = 2 * math.atan2(
        math.sqrt(a),
        math.sqrt(1 - a)
    )

    # Earth's approximate radius in kilometres.
    earth_radius_km = 6371

    distance = earth_radius_km * c

    return round(distance, 2)


def calculate_distance_between_zones(zone1, zone2):
    """
    Calculate distance between two Vadodara zones.
    """

    if zone1 not in ZONE_COORDINATES:
        raise ValueError(f"Unknown zone: {zone1}")

    if zone2 not in ZONE_COORDINATES:
        raise ValueError(f"Unknown zone: {zone2}")

    point1 = ZONE_COORDINATES[zone1]
    point2 = ZONE_COORDINATES[zone2]

    return calculate_distance_km(point1, point2)

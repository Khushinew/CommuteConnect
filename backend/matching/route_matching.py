import math
from datetime import datetime

def check_seat_availability(passenger_count, available_seats):

    return passenger_count <= available_seats

def calculate_point_to_route_distance(
    point_lat, point_lon,
    start_lat, start_lon,
    end_lat, end_lon
):
    R = 6371

    mean_lat = math.radians(
        (point_lat + start_lat + end_lat) / 3
    )

    px = R * math.radians(point_lon) * math.cos(mean_lat)
    py = R * math.radians(point_lat)

    sx = R * math.radians(start_lon) * math.cos(mean_lat)
    sy = R * math.radians(start_lat)

    ex = R * math.radians(end_lon) * math.cos(mean_lat)
    ey = R * math.radians(end_lat)

    dx = ex - sx
    dy = ey - sy

    length_squared = dx**2 + dy**2

    if length_squared == 0:
        return math.sqrt((px - sx)**2 + (py - sy)**2)

    t = ((px - sx) * dx + (py - sy) * dy) / length_squared

    t = max(0, min(1, t))

    nearest_x = sx + t * dx
    nearest_y = sy + t * dy

    distance = math.sqrt(
        (px - nearest_x)**2 + (py - nearest_y)**2
    )

    return distance

def calculate_distance(lat1, lon1, lat2, lon2):

    R = 6371

    lat1 = math.radians(lat1)
    lon1 = math.radians(lon1)

    lat2 = math.radians(lat2)
    lon2 = math.radians(lon2)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1) * math.cos(lat2)
        * math.sin(dlon / 2) ** 2
    )

    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c

def is_pickup_near_route(distance, maximum_distance=3):
    return distance <= maximum_distance

def check_time_compatibility(
    passenger_time,
    driver_time,
    maximum_difference_minutes=30
):
    time_difference = abs(
        (passenger_time - driver_time).total_seconds()
    ) / 60

    return time_difference <= maximum_difference_minutes

def calculate_route_position(
    point_lat, point_lon,
    start_lat, start_lon,
    end_lat, end_lon
):
    mean_lat = math.radians(
        (point_lat + start_lat + end_lat) / 3
    )

    px = math.radians(point_lon) * math.cos(mean_lat)
    py = math.radians(point_lat)

    sx = math.radians(start_lon) * math.cos(mean_lat)
    sy = math.radians(start_lat)

    ex = math.radians(end_lon) * math.cos(mean_lat)
    ey = math.radians(end_lat)

    dx = ex - sx
    dy = ey - sy

    length_squared = dx**2 + dy**2

    if length_squared == 0:
        return None

    t = ((px - sx) * dx + (py - sy) * dy) / length_squared

    return t

def check_same_direction(pickup_position, destination_position):
    if pickup_position is None or destination_position is None:
        return False

    return (
        0 <= pickup_position < destination_position <= 1
    )

def check_passenger_locations(
    pickup_distance,
    destination_distance,
    maximum_distance=3
):
    pickup_near_route = is_pickup_near_route(
        pickup_distance, maximum_distance
    )

    destination_near_route = is_pickup_near_route(
        destination_distance, maximum_distance
    )

    return pickup_near_route and destination_near_route

def check_basic_compatibility(passenger, driver):

    # 1. Check seat availability
    seats_available = check_seat_availability(
        passenger.passenger_count,
        driver.available_seats
    )

    # 2. Check departure-time compatibility
    time_compatible = check_time_compatibility(
        passenger.departure_time,
        driver.departure_time
    )

    # 3. Calculate pickup distance from driver's route
    pickup_distance = calculate_point_to_route_distance(
        passenger.pickup.latitude,
        passenger.pickup.longitude,
        driver.starting_location.latitude,
        driver.starting_location.longitude,
        driver.destination.latitude,
        driver.destination.longitude
    )

    # 4. Calculate destination distance from driver's route
    destination_distance = calculate_point_to_route_distance(
        passenger.destination.latitude,
        passenger.destination.longitude,
        driver.starting_location.latitude,
        driver.starting_location.longitude,
        driver.destination.latitude,
        driver.destination.longitude
    )

    # 5. Check whether both locations are near the route
    locations_compatible = check_passenger_locations(
        pickup_distance,
        destination_distance
    )

    # 6. Calculate relative positions along driver's route
    pickup_position = calculate_route_position(
        passenger.pickup.latitude,
        passenger.pickup.longitude,
        driver.starting_location.latitude,
        driver.starting_location.longitude,
        driver.destination.latitude,
        driver.destination.longitude
    )

    destination_position = calculate_route_position(
        passenger.destination.latitude,
        passenger.destination.longitude,
        driver.starting_location.latitude,
        driver.starting_location.longitude,
        driver.destination.latitude,
        driver.destination.longitude
    )

    # 7. Check travel direction
    direction_compatible = check_same_direction(
        pickup_position,
        destination_position
    )

    # 8. Combine all conditions
    return (
        seats_available
        and time_compatible
        and locations_compatible
        and direction_compatible
    )


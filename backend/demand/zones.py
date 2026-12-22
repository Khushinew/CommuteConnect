VADODARA_ZONES = {
    "Alkapuri": [
        "alkapuri",
        "rc dutt road"
    ],
    "Akota": [
        "akota",
        "akota bridge"
    ],
    "Fatehgunj": [
        "fatehgunj",
        "fatehgunj circle"
    ],
    "Sayajigunj": [
        "sayajigunj",
        "sayaji gunj"
    ],
    "Manjalpur": [
        "manjalpur"
    ],
    "Gotri": [
        "gotri",
        "gotri road"
    ],
    "Karelibaug": [
        "karelibaug"
    ],
    "Waghodia Road": [
        "waghodia road",
        "waghodia"
    ]
}


# Approximate representative coordinates for each zone.
# Format: (latitude, longitude)

ZONE_COORDINATES = {
    "Alkapuri": (22.311213, 73.171159),
    "Akota": (22.2850, 73.1800),
    "Fatehgunj": (22.335599, 73.173589),
    "Sayajigunj": (22.309750, 73.182949),
    "Manjalpur": (22.272182, 73.191106),
    "Gotri": (22.310708, 73.139178),
    "Karelibaug": (22.307190, 73.204553),
    "Waghodia Road": (22.305512, 73.239188)
}


def identify_zone(location: str):

    if not location:
        return "Unknown"

    location = location.lower().strip()

    for zone, keywords in VADODARA_ZONES.items():
        for keyword in keywords:
            if keyword in location:
                return zone

    return "Unknown"
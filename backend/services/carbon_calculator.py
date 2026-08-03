"""
EcoCode - Carbon Footprint Calculator (services/carbon_calculator.py)
Author: Alamin Mohaddis Hasan (SUKD2302289)

Implements the Green Software Foundation's Software Carbon Intensity (SCI)
specification to estimate CO₂ emissions per code execution, calibrated to
the Malaysian electricity grid since EcoCode is developed as an FYP-2
project for a Malaysian university (SEGi University).

FORMULA: C = E × I × M
  C = Carbon (gCO₂eq)
  E = Energy (kWh) = device_power_W × execution_time_s / 3,600,000
  I = Carbon Intensity = 774 gCO₂/kWh (Malaysia Peninsular Grid Emission
      Factor, 2022 - Suruhanjaya Tenaga)
  M = PUE modifier (laptop=1.0, desktop=1.1, server=1.5)

STANDARD SOURCES:
  - Suruhanjaya Tenaga (Energy Commission Malaysia). (2024). Grid Emission
    Factor (GEF) in Malaysia, 2022-2024 (Provisional).
    https://myenergystats.st.gov.my/documents/d/guest/grid-emission-factor-gef-in-malaysia-2022-2024-provisional-
  - Green Software Foundation (2023). Software Carbon Intensity (SCI) Specification.
    https://sci.greensoftware.foundation/
  - UK Department for Energy Security and Net Zero (2023). Greenhouse gas
    reporting: conversion factors 2023. Used for the car-equivalent figure
    only, since Malaysia does not yet publish its own fuel-combustion
    emission factor - the same approach used by Malaysia's own Green
    Technology and Climate Change Corporation (MGTC) in its SME Carbon
    Footprint Calculator.

DEV NOTE: If Suruhanjaya Tenaga publishes a newer GEF figure, update
CARBON_INTENSITY_G_PER_KWH and the citation comment above. Also update
AI_RULES.md Section 6. Never change this without both.
"""

from models.schemas import CarbonFootprint, DeviceType

# Malaysia Peninsular Grid Emission Factor (GEF), 2022 - gCO2eq per kWh
# Source: Suruhanjaya Tenaga (Energy Commission Malaysia), "Grid Emission
# Factor (GEF) in Malaysia, 2022-2024 (Provisional)" - 0.774 tCO2e/MWh.
# This figure is also republished on SEGi University's own Sustainability
# pages. Malaysia's grid is more carbon-intensive than the global average
# (IEA 2023 global average: 475 gCO2/kWh), making the local figure both
# more accurate for this context and more relevant to the project's
# motivation as a Malaysian-developed system.
CARBON_INTENSITY_G_PER_KWH = 774.0

# Device power consumption estimates (Watts, whole-system TDP)
# Source: ENERGY STAR 2023 device categories
DEVICE_POWER_W = {
    DeviceType.laptop: 35.0,   # Average laptop at moderate load
    DeviceType.desktop: 65.0,  # Average desktop at moderate load
    DeviceType.server: 200.0,  # Average 1U rack server at moderate load
}

# Power Usage Effectiveness (PUE) - overhead multiplier
DEVICE_PUE = {
    DeviceType.laptop: 1.0,    # Laptop = 1:1, no extra cooling overhead
    DeviceType.desktop: 1.1,   # Desktop with minor room cooling
    DeviceType.server: 1.5,    # Data center average PUE (IEA 2023)
}

# Conversion factor for the car-equivalent figure.
# Malaysia does not yet publish its own fuel-combustion emission factor for
# petrol/diesel, so this uses the UK DEFRA/DESNZ figure - the same approach
# taken by Malaysia's own Green Technology and Climate Change Corporation
# (MGTC) in its official SME Carbon Footprint Calculator, which states it
# "references DEFRA/DESNZ because it is internationally recognised, updated
# annually, and aligned with the GHG Protocol."
# Source: UK DESNZ (2023). Greenhouse gas reporting: conversion factors 2023.
# A car emits ~170g CO₂/km (average UK petrol car)
CAR_CO2_G_PER_KM = 170.0

# A smartphone charge uses ~8.22 Wh = 0.00822 kWh → ~6.4g CO₂ at the
# Malaysian grid intensity of 774 gCO2/kWh used in this module.
PHONE_CHARGE_CO2_G = 6.4


def calculate_carbon(
    execution_time_s: float,
    device_type: DeviceType,
) -> CarbonFootprint:
    """
    Calculate the estimated CO₂ footprint of a single code execution.

    Args:
        execution_time_s: How long the code ran, in seconds.
        device_type: The device category (laptop, desktop, server).

    Returns:
        CarbonFootprint model with CO₂ grams and human-readable equivalents.
    """
    power_w = DEVICE_POWER_W[device_type]
    pue = DEVICE_PUE[device_type]

    # Energy in kWh: E = P × t / 3,600,000
    energy_kwh = (power_w * execution_time_s) / 3_600_000

    # Carbon in gCO₂eq: C = E × I × PUE
    co2_grams = energy_kwh * CARBON_INTENSITY_G_PER_KWH * pue

    # Human-readable equivalents
    car_km = co2_grams / CAR_CO2_G_PER_KM
    phone_charges = co2_grams / PHONE_CHARGE_CO2_G

    # Contextual description for the UI
    if co2_grams < 0.001:
        description = "Negligible carbon footprint - excellent green code!"
    elif co2_grams < 0.01:
        description = "Very low carbon footprint. Minor optimizations possible."
    elif co2_grams < 0.1:
        description = "Low carbon footprint. Review recommendations for further gains."
    elif co2_grams < 1.0:
        description = "Moderate carbon footprint. Significant optimizations available."
    else:
        description = "High carbon footprint. Please review all recommendations urgently."

    return CarbonFootprint(
        co2_grams=round(co2_grams, 8),
        energy_kwh=round(energy_kwh, 10),
        device_type=device_type,
        car_km_equivalent=round(car_km, 6),
        phone_charges_equivalent=round(phone_charges, 4),
        description=description,
    )


def co2_to_pollution_level(co2_grams: float) -> str:
    """
    Map CO₂ grams to a named pollution level for the frontend visualizer.
    The AirPollutionScene component uses this to set smog density.

    Returns: "clean" | "light" | "moderate" | "heavy" | "critical"
    """
    if co2_grams < 0.001:
        return "clean"
    elif co2_grams < 0.01:
        return "light"
    elif co2_grams < 0.1:
        return "moderate"
    elif co2_grams < 1.0:
        return "heavy"
    else:
        return "critical"

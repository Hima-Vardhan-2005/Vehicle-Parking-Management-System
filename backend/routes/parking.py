from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from database import get_db
from models import ParkingLocation, ParkingSlot, BookingHistory, LandAssessment, User
from routes.auth import get_current_user, require_admin
from datetime import datetime, timedelta
import random
import uuid
import math

router = APIRouter(prefix="/api/parking", tags=["Parking Locations, Bookings & Assessment"])

class BookSlotRequest(BaseModel):
    slot_id: int
    vehicle_number: str
    user_id: Optional[int] = None
    user_name: Optional[str] = "Guest Driver"
    duration_hours: Optional[int] = 2

class LandAssessmentRequest(BaseModel):
    land_title: Optional[str] = "Parking Space Assessment"
    locality: Optional[str] = "Aizawl"
    address: Optional[str] = "Uploaded Site"
    owner_name: Optional[str] = "Land Owner"
    contact_phone: Optional[str] = ""
    approx_area_sqft: Optional[float] = 1500.0
    area_user_provided: Optional[bool] = False
    image_url: Optional[str] = None
    image_urls: Optional[List[str]] = None
    capture_mode: Optional[str] = "auto"
    road_access_width: Optional[str] = None
    surface_condition: Optional[str] = None
    hill_slope_angle: Optional[str] = "Gentle (0-10 deg)"
    lighting_night_safety: Optional[str] = None
    security_fencing: Optional[str] = None
    water_drainage: Optional[str] = None
    train_on_upload: Optional[bool] = False

class TrainLandImageRequest(BaseModel):
    image_data: str
    epochs: Optional[int] = 5
    road_access_width: Optional[str] = None
    surface_condition: Optional[str] = None
    hill_slope_angle: Optional[str] = "Gentle (0-10 deg)"
    lighting_night_safety: Optional[str] = None
    security_fencing: Optional[str] = None
    water_drainage: Optional[str] = None

class ValidateLandImageRequest(BaseModel):
    image_data: str

# Pre-seeded realistic parking locations across Aizawl, Mizoram
AIZAWL_PARKING_DATA = [
    {
        "name": "Bara Bazar Multi-Level Parking",
        "locality": "Dawrpui",
        "address": "Opposite Millennium Centre, Bara Bazar, Aizawl, Mizoram 796001",
        "latitude": 23.7315,
        "longitude": 92.7179,
        "hourly_rate": 30.0,
        "features": "CCTV, Multi-tier Ramp, 24/7 Guard, Covered",
        "vehicle_types": "Car, Two-Wheeler, EV",
        "image_tag": "market",
        "slots": [
            {"slot_number": "BB-G01", "slot_type": "Car", "floor": "Ground Floor", "status": "filled", "vehicle_number": "MZ-01-A-4921"},
            {"slot_number": "BB-G02", "slot_type": "Car", "floor": "Ground Floor", "status": "filled", "vehicle_number": "MZ-01-C-8812"},
            {"slot_number": "BB-G03", "slot_type": "Car", "floor": "Ground Floor", "status": "booked", "vehicle_number": "MZ-01-E-1034"},
            {"slot_number": "BB-G04", "slot_type": "Car", "floor": "Ground Floor", "status": "empty", "vehicle_number": None},
            {"slot_number": "BB-G05", "slot_type": "EV", "floor": "Ground Floor", "status": "empty", "vehicle_number": None},
            {"slot_number": "BB-101", "slot_type": "Car", "floor": "Floor 1", "status": "booked", "vehicle_number": "MZ-01-F-7622"},
            {"slot_number": "BB-102", "slot_type": "Car", "floor": "Floor 1", "status": "filled", "vehicle_number": "MZ-01-D-3190"},
            {"slot_number": "BB-103", "slot_type": "Car", "floor": "Floor 1", "status": "empty", "vehicle_number": None},
            {"slot_number": "BB-201", "slot_type": "Bike", "floor": "Floor 2", "status": "empty", "vehicle_number": None},
            {"slot_number": "BB-202", "slot_type": "Bike", "floor": "Floor 2", "status": "filled", "vehicle_number": "MZ-01-K-5541"},
            {"slot_number": "BB-203", "slot_type": "Bike", "floor": "Floor 2", "status": "booked", "vehicle_number": "MZ-01-M-9021"},
            {"slot_number": "BB-204", "slot_type": "Bike", "floor": "Floor 2", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Zarkawt Traffic Point Parking Hub",
        "locality": "Zarkawt",
        "address": "Near Baptist Church & Sikulpuikawn Junction, Zarkawt, Aizawl 796007",
        "latitude": 23.7378,
        "longitude": 92.7153,
        "hourly_rate": 25.0,
        "features": "CCTV Surveillance, Automated Ticket, Covered",
        "vehicle_types": "Car, Two-Wheeler",
        "image_tag": "junction",
        "slots": [
            {"slot_number": "ZK-01", "slot_type": "Car", "floor": "Level 1", "status": "filled", "vehicle_number": "MZ-01-B-1142"},
            {"slot_number": "ZK-02", "slot_type": "Car", "floor": "Level 1", "status": "filled", "vehicle_number": "MZ-01-H-8093"},
            {"slot_number": "ZK-03", "slot_type": "Car", "floor": "Level 1", "status": "filled", "vehicle_number": "MZ-01-N-6643"},
            {"slot_number": "ZK-04", "slot_type": "Car", "floor": "Level 1", "status": "booked", "vehicle_number": "MZ-01-P-3321"},
            {"slot_number": "ZK-05", "slot_type": "Car", "floor": "Level 1", "status": "empty", "vehicle_number": None},
            {"slot_number": "ZK-06", "slot_type": "Car", "floor": "Level 1", "status": "empty", "vehicle_number": None},
            {"slot_number": "ZK-B1", "slot_type": "Bike", "floor": "Ground", "status": "filled", "vehicle_number": "MZ-01-J-7711"},
            {"slot_number": "ZK-B2", "slot_type": "Bike", "floor": "Ground", "status": "booked", "vehicle_number": "MZ-01-L-2345"},
            {"slot_number": "ZK-B3", "slot_type": "Bike", "floor": "Ground", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Khatla Secretariat Complex Parking",
        "locality": "Khatla",
        "address": "New Secretariat Complex Road, Khatla, Aizawl, Mizoram 796001",
        "latitude": 23.7196,
        "longitude": 92.7145,
        "hourly_rate": 20.0,
        "features": "EV Charging, High Security, Open & Shaded, Wide Bays",
        "vehicle_types": "Car, Two-Wheeler, EV",
        "image_tag": "government",
        "slots": [
            {"slot_number": "KH-EV1", "slot_type": "EV", "floor": "VIP Wing", "status": "booked", "vehicle_number": "MZ-01-Q-2024"},
            {"slot_number": "KH-EV2", "slot_type": "EV", "floor": "VIP Wing", "status": "empty", "vehicle_number": None},
            {"slot_number": "KH-C1", "slot_type": "Car", "floor": "General Bay", "status": "empty", "vehicle_number": None},
            {"slot_number": "KH-C2", "slot_type": "Car", "floor": "General Bay", "status": "empty", "vehicle_number": None},
            {"slot_number": "KH-C3", "slot_type": "Car", "floor": "General Bay", "status": "filled", "vehicle_number": "MZ-01-G-5002"},
            {"slot_number": "KH-C4", "slot_type": "Car", "floor": "General Bay", "status": "booked", "vehicle_number": "MZ-01-X-9981"},
            {"slot_number": "KH-C5", "slot_type": "Car", "floor": "General Bay", "status": "empty", "vehicle_number": None},
            {"slot_number": "KH-B1", "slot_type": "Bike", "floor": "Two-Wheeler Bay", "status": "empty", "vehicle_number": None},
            {"slot_number": "KH-B2", "slot_type": "Bike", "floor": "Two-Wheeler Bay", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Chanmari West Commercial Parking Lot",
        "locality": "Chanmari",
        "address": "Near Chanmari YMA Hall, Chanmari West, Aizawl 796007",
        "latitude": 23.7460,
        "longitude": 92.7230,
        "hourly_rate": 25.0,
        "features": "CCTV, 24/7 Attendant, Easy Road Access",
        "vehicle_types": "Car, Two-Wheeler",
        "image_tag": "commercial",
        "slots": [
            {"slot_number": "CM-01", "slot_type": "Car", "floor": "Basement", "status": "filled", "vehicle_number": "MZ-01-C-1982"},
            {"slot_number": "CM-02", "slot_type": "Car", "floor": "Basement", "status": "filled", "vehicle_number": "MZ-01-D-4412"},
            {"slot_number": "CM-03", "slot_type": "Car", "floor": "Basement", "status": "filled", "vehicle_number": "MZ-01-A-9922"},
            {"slot_number": "CM-04", "slot_type": "Car", "floor": "Basement", "status": "booked", "vehicle_number": "MZ-01-R-3100"},
            {"slot_number": "CM-05", "slot_type": "Car", "floor": "Basement", "status": "booked", "vehicle_number": "MZ-01-H-4455"},
            {"slot_number": "CM-06", "slot_type": "Car", "floor": "Basement", "status": "filled", "vehicle_number": "MZ-01-L-8833"},
        ]
    },
    {
        "name": "Mission Veng Hospital & Market Parking",
        "locality": "Mission Veng",
        "address": "Hospital Road, Near Synod Conference Centre, Mission Veng, Aizawl",
        "latitude": 23.7140,
        "longitude": 92.7225,
        "hourly_rate": 15.0,
        "features": "Wheelchair Accessible, Security Guard, Shaded Bays",
        "vehicle_types": "Car, Two-Wheeler",
        "image_tag": "hospital",
        "slots": [
            {"slot_number": "MV-01", "slot_type": "Car", "floor": "North Yard", "status": "empty", "vehicle_number": None},
            {"slot_number": "MV-02", "slot_type": "Car", "floor": "North Yard", "status": "empty", "vehicle_number": None},
            {"slot_number": "MV-03", "slot_type": "Car", "floor": "North Yard", "status": "booked", "vehicle_number": "MZ-01-E-7112"},
            {"slot_number": "MV-04", "slot_type": "Car", "floor": "North Yard", "status": "filled", "vehicle_number": "MZ-01-F-1200"},
            {"slot_number": "MV-05", "slot_type": "Car", "floor": "North Yard", "status": "empty", "vehicle_number": None},
            {"slot_number": "MV-B1", "slot_type": "Bike", "floor": "Bike Deck", "status": "empty", "vehicle_number": None},
            {"slot_number": "MV-B2", "slot_type": "Bike", "floor": "Bike Deck", "status": "booked", "vehicle_number": "MZ-01-J-9901"},
            {"slot_number": "MV-B3", "slot_type": "Bike", "floor": "Bike Deck", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Bawngkawn Junction Smart Parking Plaza",
        "locality": "Bawngkawn",
        "address": "Highway Junction, Bawngkawn, Aizawl, Mizoram 796014",
        "latitude": 23.7582,
        "longitude": 92.7351,
        "hourly_rate": 20.0,
        "features": "Automated Sensor, EV Fast Charger, Guarded, CCTV",
        "vehicle_types": "Car, Two-Wheeler, EV",
        "image_tag": "highway",
        "slots": [
            {"slot_number": "BK-01", "slot_type": "Car", "floor": "Ground", "status": "filled", "vehicle_number": "MZ-01-T-6543"},
            {"slot_number": "BK-02", "slot_type": "Car", "floor": "Ground", "status": "filled", "vehicle_number": "MZ-01-W-1212"},
            {"slot_number": "BK-03", "slot_type": "EV", "floor": "Ground", "status": "empty", "vehicle_number": None},
            {"slot_number": "BK-04", "slot_type": "Car", "floor": "Ground", "status": "empty", "vehicle_number": None},
            {"slot_number": "BK-05", "slot_type": "Car", "floor": "Ground", "status": "booked", "vehicle_number": "MZ-01-Y-7788"},
            {"slot_number": "BK-06", "slot_type": "Bike", "floor": "Ground", "status": "empty", "vehicle_number": None},
            {"slot_number": "BK-07", "slot_type": "Bike", "floor": "Ground", "status": "filled", "vehicle_number": "MZ-01-M-3411"},
            {"slot_number": "BK-08", "slot_type": "Bike", "floor": "Ground", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Kulikawn General Hospital Parking",
        "locality": "Kulikawn",
        "address": "Main Road, Kulikawn, Aizawl, Mizoram 796005",
        "latitude": 23.6980,
        "longitude": 92.7190,
        "hourly_rate": 15.0,
        "features": "CCTV, 24/7 Security, Shaded Bays",
        "vehicle_types": "Car, Two-Wheeler",
        "image_tag": "hospital",
        "slots": [
            {"slot_number": "KK-01", "slot_type": "Car", "floor": "Ground", "status": "empty", "vehicle_number": None},
            {"slot_number": "KK-02", "slot_type": "Car", "floor": "Ground", "status": "filled", "vehicle_number": "MZ-01-D-2211"},
            {"slot_number": "KK-03", "slot_type": "Bike", "floor": "Ground", "status": "empty", "vehicle_number": None},
            {"slot_number": "KK-04", "slot_type": "Car", "floor": "Ground", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Ramhlun Sports Complex Parking Yard",
        "locality": "Ramhlun",
        "address": "Sports Complex Road, Ramhlun North, Aizawl, Mizoram",
        "latitude": 23.7505,
        "longitude": 92.7430,
        "hourly_rate": 20.0,
        "features": "Wide Open Bays, Event Friendly, CCTV",
        "vehicle_types": "Car, Two-Wheeler, EV",
        "image_tag": "sports",
        "slots": [
            {"slot_number": "RM-01", "slot_type": "Car", "floor": "East Wing", "status": "empty", "vehicle_number": None},
            {"slot_number": "RM-02", "slot_type": "Car", "floor": "East Wing", "status": "booked", "vehicle_number": "MZ-01-K-4421"},
            {"slot_number": "RM-03", "slot_type": "EV", "floor": "East Wing", "status": "empty", "vehicle_number": None},
            {"slot_number": "RM-04", "slot_type": "Bike", "floor": "East Wing", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "MZU Campus Gateway Parking Lot",
        "locality": "Tanhril",
        "address": "Mizoram University Main Gate, Tanhril, Aizawl, Mizoram 796004",
        "latitude": 23.7360,
        "longitude": 92.6640,
        "hourly_rate": 10.0,
        "features": "University Guarded, EV Charging, Shaded Trees",
        "vehicle_types": "Car, Two-Wheeler, EV",
        "image_tag": "campus",
        "slots": [
            {"slot_number": "MZU-01", "slot_type": "Car", "floor": "Gate Yard", "status": "empty", "vehicle_number": None},
            {"slot_number": "MZU-02", "slot_type": "Car", "floor": "Gate Yard", "status": "empty", "vehicle_number": None},
            {"slot_number": "MZU-03", "slot_type": "Bike", "floor": "Gate Yard", "status": "empty", "vehicle_number": None},
            {"slot_number": "MZU-04", "slot_type": "EV", "floor": "Gate Yard", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "ISBT Thuampui Bus & Vehicle Terminal",
        "locality": "Thuampui",
        "address": "Inter-State Bus Terminal, Thuampui, Aizawl, Mizoram 796017",
        "latitude": 23.7680,
        "longitude": 92.7480,
        "hourly_rate": 20.0,
        "features": "Multi-tier, 24/7 Transit, Heavy Duty Ramp",
        "vehicle_types": "Car, Two-Wheeler, Bus",
        "image_tag": "terminal",
        "slots": [
            {"slot_number": "IS-01", "slot_type": "Car", "floor": "Transit Deck", "status": "empty", "vehicle_number": None},
            {"slot_number": "IS-02", "slot_type": "Car", "floor": "Transit Deck", "status": "filled", "vehicle_number": "MZ-01-A-1299"},
            {"slot_number": "IS-03", "slot_type": "Car", "floor": "Transit Deck", "status": "empty", "vehicle_number": None},
            {"slot_number": "IS-04", "slot_type": "Bike", "floor": "Transit Deck", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Sairang Railway Station Parking Lot",
        "locality": "Sairang",
        "address": "Station Approach Road, Sairang, Aizawl District, Mizoram",
        "latitude": 23.7980,
        "longitude": 92.6580,
        "hourly_rate": 20.0,
        "features": "Railway Station Transit, Covered, CCTV, Guarded",
        "vehicle_types": "Car, Two-Wheeler, EV",
        "image_tag": "railway",
        "slots": [
            {"slot_number": "SR-01", "slot_type": "Car", "floor": "Station Concourse", "status": "empty", "vehicle_number": None},
            {"slot_number": "SR-02", "slot_type": "Car", "floor": "Station Concourse", "status": "empty", "vehicle_number": None},
            {"slot_number": "SR-03", "slot_type": "Bike", "floor": "Station Concourse", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Lengpui Airport Public Parking Plaza",
        "locality": "Lengpui",
        "address": "Airport Terminal Road, Lengpui, Mizoram 796410",
        "latitude": 23.8407,
        "longitude": 92.6192,
        "hourly_rate": 40.0,
        "features": "Airport Security, Dedicated EV Charging, Long-stay Discount",
        "vehicle_types": "Car, Two-Wheeler, EV",
        "image_tag": "airport",
        "slots": [
            {"slot_number": "LP-01", "slot_type": "Car", "floor": "Terminal Forecourt", "status": "empty", "vehicle_number": None},
            {"slot_number": "LP-02", "slot_type": "Car", "floor": "Terminal Forecourt", "status": "filled", "vehicle_number": "MZ-01-P-8800"},
            {"slot_number": "LP-03", "slot_type": "EV", "floor": "Terminal Forecourt", "status": "empty", "vehicle_number": None},
            {"slot_number": "LP-04", "slot_type": "Bike", "floor": "Terminal Forecourt", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Lunglei Main Bazar Central Parking",
        "locality": "Bazar Veng",
        "address": "Main Bazar Road, Lunglei, Mizoram 796701",
        "latitude": 22.8875,
        "longitude": 92.7380,
        "hourly_rate": 20.0,
        "features": "District Center, Guarded, CCTV",
        "vehicle_types": "Car, Two-Wheeler",
        "image_tag": "district",
        "slots": [
            {"slot_number": "LL-01", "slot_type": "Car", "floor": "Level 1", "status": "empty", "vehicle_number": None},
            {"slot_number": "LL-02", "slot_type": "Car", "floor": "Level 1", "status": "filled", "vehicle_number": "MZ-02-A-5012"},
            {"slot_number": "LL-03", "slot_type": "Bike", "floor": "Ground", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Champhai Indo-Myanmar Border Trade Parking",
        "locality": "Vengthlang",
        "address": "Main Bazar, Champhai, Mizoram 796321",
        "latitude": 23.4750,
        "longitude": 93.3280,
        "hourly_rate": 25.0,
        "features": "Border Trade Parking, Security Guard, Open Bays",
        "vehicle_types": "Car, Two-Wheeler, Commercial",
        "image_tag": "border",
        "slots": [
            {"slot_number": "CP-01", "slot_type": "Car", "floor": "Main Yard", "status": "empty", "vehicle_number": None},
            {"slot_number": "CP-02", "slot_type": "Car", "floor": "Main Yard", "status": "empty", "vehicle_number": None},
            {"slot_number": "CP-03", "slot_type": "Bike", "floor": "Main Yard", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Kolasib Diakkawn Highway Hub Parking",
        "locality": "Diakkawn",
        "address": "NH-54 Intersection, Diakkawn, Kolasib, Mizoram 796081",
        "latitude": 24.2340,
        "longitude": 92.6840,
        "hourly_rate": 20.0,
        "features": "Highway Hub, 24/7 Food & Fuel Access, Guarded",
        "vehicle_types": "Car, Two-Wheeler, EV",
        "image_tag": "highway",
        "slots": [
            {"slot_number": "KL-01", "slot_type": "Car", "floor": "Forecourt", "status": "empty", "vehicle_number": None},
            {"slot_number": "KL-02", "slot_type": "Car", "floor": "Forecourt", "status": "empty", "vehicle_number": None},
            {"slot_number": "KL-03", "slot_type": "Bike", "floor": "Forecourt", "status": "empty", "vehicle_number": None},
        ]
    },
    {
        "name": "Serchhip Bazar Veng Central Parking",
        "locality": "Bazar Veng",
        "address": "Main Town Bazar, Serchhip, Mizoram 796181",
        "latitude": 23.3100,
        "longitude": 92.8520,
        "hourly_rate": 15.0,
        "features": "Market Access, Paved Surface, CCTV",
        "vehicle_types": "Car, Two-Wheeler",
        "image_tag": "market",
        "slots": [
            {"slot_number": "SC-01", "slot_type": "Car", "floor": "Ground", "status": "empty", "vehicle_number": None},
            {"slot_number": "SC-02", "slot_type": "Bike", "floor": "Ground", "status": "empty", "vehicle_number": None},
        ]
    }
]

def seed_parking_data_if_empty(db: Session):
    for loc_data in AIZAWL_PARKING_DATA:
        existing = db.query(ParkingLocation).filter(ParkingLocation.name == loc_data["name"]).first()
        if existing:
            continue

        slots_data = loc_data["slots"]
        total = len(slots_data)
        empty_count = sum(1 for s in slots_data if s["status"] == "empty")
        booked_count = sum(1 for s in slots_data if s["status"] == "booked")
        filled_count = sum(1 for s in slots_data if s["status"] == "filled")

        status_str = "Available"
        if empty_count == 0:
            status_str = "Full"
        elif empty_count <= 2:
            status_str = "Limited"

        location = ParkingLocation(
            name=loc_data["name"],
            locality=loc_data["locality"],
            address=loc_data["address"],
            city="Aizawl" if "Aizawl" in loc_data["address"] else loc_data["locality"],
            state="Mizoram",
            latitude=loc_data["latitude"],
            longitude=loc_data["longitude"],
            hourly_rate=loc_data["hourly_rate"],
            total_slots=total,
            available_slots=empty_count,
            booked_slots=booked_count,
            occupied_slots=filled_count,
            status=status_str,
            vehicle_types=loc_data["vehicle_types"],
            image_tag=loc_data["image_tag"],
            features=loc_data["features"]
        )
        db.add(location)
        db.commit()
        db.refresh(location)

        for s in slots_data:
            slot = ParkingSlot(
                location_id=location.id,
                slot_number=s["slot_number"],
                slot_type=s["slot_type"],
                floor=s["floor"],
                status=s["status"],
                vehicle_number=s.get("vehicle_number")
            )
            db.add(slot)
        db.commit()

def seed_sample_history_if_empty(db: Session):
    existing = db.query(BookingHistory).count()
    if existing > 0:
        return

    sample_bookings = [
        {
            "booking_reference": "AZW-BK-9182",
            "user_name": "Lalremruata Colney",
            "slot_id": 1,
            "slot_number": "BB-G03",
            "slot_type": "Car",
            "floor": "Ground Floor",
            "location_id": 1,
            "location_name": "Bara Bazar Multi-Level Parking",
            "locality": "Dawrpui",
            "address": "Opposite Millennium Centre, Bara Bazar, Aizawl",
            "vehicle_number": "MZ-01-E-1034",
            "hourly_rate": 30.0,
            "total_amount": 60.0,
            "duration_hours": 2,
            "status": "ACTIVE",
            "booked_at": datetime.utcnow() - timedelta(minutes=45)
        },
        {
            "booking_reference": "AZW-BK-7219",
            "user_name": "Vanlalhruaii Sailo",
            "slot_id": 6,
            "slot_number": "BB-101",
            "slot_type": "Car",
            "floor": "Floor 1",
            "location_id": 1,
            "location_name": "Bara Bazar Multi-Level Parking",
            "locality": "Dawrpui",
            "address": "Opposite Millennium Centre, Bara Bazar, Aizawl",
            "vehicle_number": "MZ-01-F-7622",
            "hourly_rate": 30.0,
            "total_amount": 90.0,
            "duration_hours": 3,
            "status": "ACTIVE",
            "booked_at": datetime.utcnow() - timedelta(hours=1, minutes=20)
        },
        {
            "booking_reference": "AZW-BK-4091",
            "user_name": "C. Lalthanmawia",
            "slot_id": 13,
            "slot_number": "ZK-04",
            "slot_type": "Car",
            "floor": "Level 1",
            "location_id": 2,
            "location_name": "Zarkawt Traffic Point Parking Hub",
            "locality": "Zarkawt",
            "address": "Near Sikulpuikawn Junction, Zarkawt, Aizawl",
            "vehicle_number": "MZ-01-P-3321",
            "hourly_rate": 25.0,
            "total_amount": 50.0,
            "duration_hours": 2,
            "status": "ACTIVE",
            "booked_at": datetime.utcnow() - timedelta(minutes=15)
        },
        {
            "booking_reference": "AZW-BK-2384",
            "user_name": "Lalhmangaiha",
            "slot_id": 21,
            "slot_number": "KH-EV1",
            "slot_type": "EV",
            "floor": "VIP Wing",
            "location_id": 3,
            "location_name": "Khatla Secretariat Complex Parking",
            "locality": "Khatla",
            "address": "New Secretariat Complex Road, Khatla, Aizawl",
            "vehicle_number": "MZ-01-Q-2024",
            "hourly_rate": 20.0,
            "total_amount": 80.0,
            "duration_hours": 4,
            "status": "COMPLETED",
            "booked_at": datetime.utcnow() - timedelta(days=1, hours=3),
            "completed_at": datetime.utcnow() - timedelta(days=1)
        },
        {
            "booking_reference": "AZW-BK-1102",
            "user_name": "Zonunsanga",
            "slot_id": 30,
            "slot_number": "CM-04",
            "slot_type": "Car",
            "floor": "Basement",
            "location_id": 4,
            "location_name": "Chanmari West Commercial Parking Lot",
            "locality": "Chanmari",
            "address": "Near Chanmari YMA Hall, Chanmari West, Aizawl",
            "vehicle_number": "MZ-01-R-3100",
            "hourly_rate": 25.0,
            "total_amount": 50.0,
            "duration_hours": 2,
            "status": "COMPLETED",
            "booked_at": datetime.utcnow() - timedelta(days=3),
            "completed_at": datetime.utcnow() - timedelta(days=3, hours=-2)
        }
    ]

    for b in sample_bookings:
        rec = BookingHistory(**b)
        db.add(rec)
    db.commit()

def haversine_km(lat1, lon1, lat2, lon2):
    R = 6371.0 # Earth's radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

@router.get("/locations")
def get_parking_locations(
    locality: Optional[str] = None,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    radius_km: Optional[float] = None,
    db: Session = Depends(get_db)
):
    seed_parking_data_if_empty(db)
    
    query = db.query(ParkingLocation)
    if locality and locality.strip() and locality.strip().lower() != 'all':
        pattern = f"%{locality.strip()}%"
        from sqlalchemy import or_
        query = query.filter(
            or_(
                ParkingLocation.locality.ilike(pattern),
                ParkingLocation.name.ilike(pattern),
                ParkingLocation.address.ilike(pattern),
                ParkingLocation.city.ilike(pattern)
            )
        )
    
    locations = query.all()
    result = []
    for loc in locations:
        loc_dict = loc.to_dict()
        slots = db.query(ParkingSlot).filter(ParkingSlot.location_id == loc.id).all()
        loc_dict["slots"] = [slot.to_dict() for slot in slots]

        dist = None
        if lat is not None and lng is not None and loc.latitude is not None and loc.longitude is not None:
            dist = round(haversine_km(lat, lng, loc.latitude, loc.longitude), 2)
            loc_dict["distance_km"] = dist

        # If radius_km is specified, filter out locations further than radius
        if radius_km is not None and dist is not None:
            if dist > radius_km:
                continue

        result.append(loc_dict)
    
    # Sort by distance if lat & lng are provided
    if lat is not None and lng is not None:
        result.sort(key=lambda x: x.get("distance_km", 999999))
    
    return {
        "city": "Aizawl",
        "state": "Mizoram",
        "total_locations": len(result),
        "locations": result
    }

@router.get("/locations/{location_id}")
def get_location_details(location_id: int, db: Session = Depends(get_db)):
    seed_parking_data_if_empty(db)
    loc = db.query(ParkingLocation).filter(ParkingLocation.id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Parking location not found")
    
    slots = db.query(ParkingSlot).filter(ParkingSlot.location_id == location_id).all()
    data = loc.to_dict()
    data["slots"] = [slot.to_dict() for slot in slots]
    return data

@router.post("/book-slot")
def book_parking_slot(req: BookSlotRequest, db: Session = Depends(get_db)):
    slot = db.query(ParkingSlot).filter(ParkingSlot.id == req.slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Parking slot not found")
    
    if slot.status == "filled":
        raise HTTPException(status_code=400, detail="This slot is already filled / occupied by another vehicle.")
    
    if slot.status == "booked":
        raise HTTPException(status_code=400, detail="This slot is already booked / reserved.")
    
    location = db.query(ParkingLocation).filter(ParkingLocation.id == slot.location_id).first()
    
    # Mark slot as booked
    slot.status = "booked"
    slot.vehicle_number = req.vehicle_number.strip().upper()
    slot.booked_at = datetime.utcnow()
    slot.booked_by_user_id = req.user_id
    
    # Update location slot counters
    if location:
        location.available_slots = max(0, location.available_slots - 1)
        location.booked_slots = location.booked_slots + 1
        if location.available_slots == 0:
            location.status = "Full"
        elif location.available_slots <= 2:
            location.status = "Limited"
    
    # Record into BookingHistory
    duration = req.duration_hours or 2
    rate = location.hourly_rate if location else 25.0
    total_cost = duration * rate
    ref_code = f"AZW-BK-{random.randint(1000, 9999)}"

    history_entry = BookingHistory(
        booking_reference=ref_code,
        user_id=req.user_id,
        user_name=req.user_name or "Guest Driver",
        slot_id=slot.id,
        slot_number=slot.slot_number,
        slot_type=slot.slot_type,
        floor=slot.floor,
        location_id=location.id if location else 0,
        location_name=location.name if location else "Aizawl Parking Hub",
        locality=location.locality if location else "Aizawl",
        address=location.address if location else "Aizawl, Mizoram",
        vehicle_number=req.vehicle_number.strip().upper(),
        hourly_rate=rate,
        total_amount=total_cost,
        duration_hours=duration,
        status="ACTIVE",
        booked_at=datetime.utcnow()
    )
    db.add(history_entry)
    db.commit()
    db.refresh(slot)
    db.refresh(history_entry)
    
    return {
        "message": f"Slot {slot.slot_number} reserved successfully in {location.name if location else 'Aizawl'}! Reference: {ref_code}",
        "booking": history_entry.to_dict(),
        "slot": slot.to_dict(),
        "location": location.to_dict() if location else None
    }

@router.get("/bookings")
def get_booking_history(user_id: Optional[int] = None, db: Session = Depends(get_db)):
    seed_sample_history_if_empty(db)
    query = db.query(BookingHistory)
    if user_id:
        query = query.filter(BookingHistory.user_id == user_id)
    
    bookings = query.order_by(BookingHistory.booked_at.desc()).all()
    return {
        "total": len(bookings),
        "bookings": [b.to_dict() for b in bookings]
    }

@router.post("/cancel-booking/{slot_id}")
def cancel_booking(slot_id: int, db: Session = Depends(get_db)):
    slot = db.query(ParkingSlot).filter(ParkingSlot.id == slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Parking slot not found")
    
    if slot.status != "booked":
        raise HTTPException(status_code=400, detail="Only booked slots can be cancelled.")
    
    slot.status = "empty"
    slot.vehicle_number = None
    slot.booked_at = None
    slot.booked_by_user_id = None
    
    location = db.query(ParkingLocation).filter(ParkingLocation.id == slot.location_id).first()
    if location:
        location.available_slots += 1
        location.booked_slots = max(0, location.booked_slots - 1)
        if location.available_slots > 2:
            location.status = "Available"
        elif location.available_slots > 0:
            location.status = "Limited"
            
    # Also update any active booking in history for this slot
    active_history = db.query(BookingHistory).filter(
        BookingHistory.slot_id == slot_id,
        BookingHistory.status == "ACTIVE"
    ).order_by(BookingHistory.booked_at.desc()).first()
    
    if active_history:
        active_history.status = "CANCELLED"
        active_history.completed_at = datetime.utcnow()

    db.commit()
    db.refresh(slot)
    
    return {
        "message": f"Reservation for slot {slot.slot_number} has been released and is now empty.",
        "slot": slot.to_dict()
    }

@router.post("/bookings/{booking_id}/complete")
def complete_booking(booking_id: int, db: Session = Depends(get_db)):
    booking = db.query(BookingHistory).filter(BookingHistory.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    booking.status = "COMPLETED"
    booking.completed_at = datetime.utcnow()
    
    # Release the slot back to empty if it was still booked
    slot = db.query(ParkingSlot).filter(ParkingSlot.id == booking.slot_id).first()
    if slot and slot.status == "booked":
        slot.status = "empty"
        slot.vehicle_number = None
        slot.booked_at = None
        slot.booked_by_user_id = None
        
        loc = db.query(ParkingLocation).filter(ParkingLocation.id == slot.location_id).first()
        if loc:
            loc.available_slots += 1
            loc.booked_slots = max(0, loc.booked_slots - 1)
    
    db.commit()
    return {"message": "Booking marked as completed and slot freed up.", "booking": booking.to_dict()}


# -------------------------------------------------------------
# LAND / PUBLIC PARKING EVALUATION & ASSESSMENT ENDPOINTS
# -------------------------------------------------------------

def _ensure_valid_parking_image(image_input: str) -> dict:
    """Validates that the uploaded image is a parking space/land plot; raises HTTP 422 otherwise."""
    from ml_pipeline.parking_evaluator import ParkingSpaceEvaluator
    evaluator = ParkingSpaceEvaluator.get_instance()
    validation = evaluator.validate_parking_space_image(image_input)
    if not validation.get("is_parking_space", True):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=validation.get("reason") or "Uploaded image is not a valid parking space or land plot.",
        )
    return validation


def evaluate_parking_feasibility(req: LandAssessmentRequest):
    """
    Evaluates uploaded land image automatically across sanitation, lighting,
    rain protection, surface, drainage, road access, and perimeter fencing,
    combined with user-provided area and terrain inclination.
    """
    score = 100
    factors = []
    recommendations = []

    ai_vision_data = None
    four_sections_data = None
    training_report = None
    site_attrs = {
        k: v for k, v in {
            "road_access_width": req.road_access_width,
            "surface_condition": req.surface_condition,
            "hill_slope_angle": req.hill_slope_angle,
            "lighting_night_safety": req.lighting_night_safety,
            "security_fencing": req.security_fencing,
            "water_drainage": req.water_drainage,
        }.items() if v
    }
    single_img = req.image_url or (req.image_urls[0] if req.image_urls and len(req.image_urls) > 0 else None)

    calculated_dims = None
    if single_img:
        _ensure_valid_parking_image(single_img)

        if req.train_on_upload:
            try:
                from ml_pipeline.land_4section_model import Land4SectionEvaluator
                four_eval = Land4SectionEvaluator.get_instance()
                training_report = four_eval.train_on_uploaded_image(single_img, site_attrs=site_attrs, epochs=4)
            except Exception as e:
                print(f"[4-Section Online Train] Notice: {e}")

        try:
            from ml_pipeline.parking_evaluator import ParkingSpaceEvaluator
            evaluator = ParkingSpaceEvaluator.get_instance()

            ai_eval = evaluator.evaluate_parking_image(single_img, capture_mode="auto", site_attrs=site_attrs)
            ai_vision_data = ai_eval
            four_sections_data = ai_eval.get("four_sections")
            calculated_dims = ai_eval.get("image_dimensions_calculated")

            light_score = ai_eval["lighting_analysis"]["lighting_safety_score"]
            factors.append({
                "name": f"AI Lighting Analysis ({ai_eval['lighting_analysis']['category']})",
                "score": light_score,
                "status": "Safe" if light_score >= 80 else ("Moderate" if light_score >= 60 else "Dim/At Risk"),
                "category": "Deep Learning Vision",
                "notes": ai_eval["lighting_analysis"]["recommendation"]
            })

            unet_cov = ai_eval["unet_segmentation"]["parking_ground_coverage_pct"]
            factors.append({
                "name": f"AI U-Net Parking Space Delineation ({unet_cov}% coverage)",
                "score": ai_eval["unet_segmentation"]["boundary_clarity_score"],
                "status": "High Usability" if unet_cov > 35 else "Irregular/Narrow",
                "category": "Deep Learning Vision",
                "notes": f"Surface: {ai_eval['unet_segmentation']['surface_suitability']}."
            })

            yolo_empty = ai_eval["yolo_evaluation"]["available_slots"]
            yolo_occ = ai_eval["yolo_evaluation"]["occupied_slots"]
            factors.append({
                "name": f"AI YOLO Detection ({yolo_empty} Empty / {yolo_occ} Occupied)",
                "score": min(98, max(50, 75 + yolo_empty * 2)),
                "status": "Active Bays Verified",
                "category": "Deep Learning Vision",
                "notes": f"YOLOv8 detected {yolo_empty + yolo_occ} total slot configurations with {ai_eval['yolo_evaluation']['occupancy_rate_pct']}% active occupancy."
            })

            score = int((score * 0.60) + (ai_eval["composite_evaluation"]["overall_score"] * 0.40))
            vision_composite_score = int(round(ai_eval["composite_evaluation"]["overall_score"]))
        except Exception as e:
            print(f"[AI Vision Assessment] Fallback notice: {e}")
            vision_composite_score = None
    else:
        vision_composite_score = None

    after_vision_score = score

    try:
        if four_sections_data is None and single_img:
            from ml_pipeline.land_4section_model import Land4SectionEvaluator
            four_eval = Land4SectionEvaluator.get_instance()
            four_sections_data = four_eval.predict_four_sections(
                single_img,
                site_attrs=site_attrs,
                vision_eval=ai_vision_data if isinstance(ai_vision_data, dict) else None,
            )
    except Exception as e:
        print(f"[4-Section Land Model] Fallback notice: {e}")

    detected = (four_sections_data or {}).get("detected_attributes") or {}

    score_adjustments = []

    # Factor 1: Road Access Width (Image-detected unless supplied)
    road = req.road_access_width or detected.get("road_access_width") or "Double Lane (> 16 ft)"
    if "Double Lane" in road:
        score_adjustments.append({"label": "Road Access", "impact": 0, "detail": road})
        factors.append({
            "name": "Road Access & Entry Width",
            "score": 95,
            "status": "Excellent",
            "category": "Accessibility",
            "notes": "Detected wide entry access allowing smooth vehicle entry and turnaround."
        })
    elif "Single Lane" in road:
        score -= 15
        score_adjustments.append({"label": "Road Access", "impact": -15, "detail": road})
        factors.append({
            "name": "Road Access & Entry Width",
            "score": 70,
            "status": "Moderate",
            "category": "Accessibility",
            "notes": "Detected single-lane approach; requires designated entry/exit signalling or convex mirror."
        })
        recommendations.append("Install an entrance convex mirror & digital Entry/Exit signal lamp.")
    else:
        score -= 30
        score_adjustments.append({"label": "Road Access", "impact": -30, "detail": road})
        factors.append({
            "name": "Road Access & Entry Width",
            "score": 45,
            "status": "Challenging",
            "category": "Accessibility",
            "notes": "Detected narrow entry limits larger SUV entry; better suited for compact cars and 2-wheelers."
        })
        recommendations.append("Restrict large SUVs and focus lot bays on hatchbacks and two-wheelers.")

    # Factor 2: Slope & Terrain Gradient (User-provided inclination)
    slope = req.hill_slope_angle or detected.get("hill_slope_angle") or "Gentle (0-10 deg)"
    if "Gentle" in slope or "Flat" in slope:
        score_adjustments.append({"label": "Inclination", "impact": 0, "detail": slope})
        factors.append({
            "name": "Slope & Terrain Incline",
            "score": 90,
            "status": "Ideal",
            "category": "Topography",
            "notes": "Low gradient prevents vehicle roll-back and allows standard parking bay layout."
        })
    elif "Moderate" in slope:
        score -= 12
        score_adjustments.append({"label": "Inclination", "impact": -12, "detail": slope})
        factors.append({
            "name": "Slope & Terrain Incline",
            "score": 72,
            "status": "Acceptable",
            "category": "Topography",
            "notes": "Moderate incline; concrete wheel stoppers and retaining berms are required."
        })
        recommendations.append("Install heavy-duty rubberized or concrete wheel stoppers on all bays.")
    else:
        score -= 25
        score_adjustments.append({"label": "Inclination", "impact": -25, "detail": slope})
        factors.append({
            "name": "Slope & Terrain Incline",
            "score": 50,
            "status": "Critical",
            "category": "Topography",
            "notes": "Steep hill terrace; civil earth-levelling or stepped multi-deck platform needed."
        })
        recommendations.append("Carry out earth cut-and-fill levelling or build reinforced steel platform decks.")

    # Factor 3: Ground Surface Condition (Image-detected)
    surface = req.surface_condition or detected.get("surface_condition") or "Paved Concrete"
    if "Concrete" in surface:
        score_adjustments.append({"label": "Surface", "impact": 0, "detail": surface})
        factors.append({
            "name": "Surface Pavement Durability",
            "score": 95,
            "status": "Superior",
            "category": "Infrastructure",
            "notes": "Detected concrete pavement handles heavy axle loads during heavy monsoons."
        })
    elif "Asphalt" in surface:
        score_adjustments.append({"label": "Surface", "impact": 0, "detail": surface})
        factors.append({
            "name": "Surface Pavement Durability",
            "score": 85,
            "status": "Good",
            "category": "Infrastructure",
            "notes": "Detected asphalt surface; periodically check for water seepage cracking."
        })
    elif "Gravel" in surface:
        score -= 15
        score_adjustments.append({"label": "Surface", "impact": -15, "detail": surface})
        factors.append({
            "name": "Surface Pavement Durability",
            "score": 60,
            "status": "Needs Work",
            "category": "Infrastructure",
            "notes": "Detected gravel surface may skid on slopes during rains; compacting and concreting advised."
        })
        recommendations.append("Apply compacted paver blocks or concrete topping to eliminate gravel slippage.")
    else:
        score -= 28
        score_adjustments.append({"label": "Surface", "impact": -28, "detail": surface})
        factors.append({
            "name": "Surface Pavement Durability",
            "score": 40,
            "status": "Unpaved",
            "category": "Infrastructure",
            "notes": "Detected mud or uneven unpaved surface becomes slippery during rain and is prone to rutting."
        })
        recommendations.append("Pave with interlocking concrete paver tiles or 100mm reinforced slab.")

    # Factor 4: Water Drainage & Rain Protection (Image-detected)
    drain = req.water_drainage or detected.get("water_drainage") or "Adequate Drainage"
    if "Adequate" in drain or "Covered" in drain:
        score_adjustments.append({"label": "Drainage / Rain", "impact": 0, "detail": drain})
        factors.append({
            "name": "Drainage & Rain Protection",
            "score": 92 if "Covered" in drain else 88,
            "status": "Effective",
            "category": "Environmental",
            "notes": "Image inspection indicates covered shelter or effective runoff drainage."
        })
    else:
        score -= 15
        score_adjustments.append({"label": "Drainage / Rain", "impact": -15, "detail": drain})
        factors.append({
            "name": "Drainage & Rain Protection",
            "score": 55,
            "status": "At Risk",
            "category": "Environmental",
            "notes": "Image inspection detected exposure or waterlogging risk during heavy rain."
        })
        recommendations.append("Construct reinforced perimeter U-drains and shed roofing to protect bays from rain.")

    # Factor 5: Lighting & Night Security (Image-detected)
    light = req.lighting_night_safety or detected.get("lighting_night_safety") or "Moderate Streetlight"
    if "Bright" in light or "Floodlight" in light:
        score_adjustments.append({"label": "Lighting", "impact": 0, "detail": light})
        factors.append({
            "name": "Night Illumination & CCTV",
            "score": 92,
            "status": "Optimal",
            "category": "Security",
            "notes": "Strong illumination detected, supporting clear visibility and safe parking."
        })
    elif "Moderate" in light:
        score -= 8
        score_adjustments.append({"label": "Lighting", "impact": -8, "detail": light})
        factors.append({
            "name": "Night Illumination & CCTV",
            "score": 68,
            "status": "Moderate",
            "category": "Security",
            "notes": "Moderate lighting detected; supplement with LED floodlights and CCTV."
        })
        recommendations.append("Mount 2x 50W Solar LED motion-sensor floodlights and night-vision IP CCTV.")
    else:
        score -= 18
        score_adjustments.append({"label": "Lighting", "impact": -18, "detail": light})
        factors.append({
            "name": "Night Illumination & CCTV",
            "score": 45,
            "status": "Dim / Low Visibility",
            "category": "Security",
            "notes": "Low illumination detected in image; high-lumen lighting upgrades are required before operation."
        })
        recommendations.append("Install bright overhead LED floodlights covering all bays and entry paths.")

    site_factor_score = score

    fencing = req.security_fencing or detected.get("security_fencing") or "Partial Fencing"

    # Capacity & Revenue: if photo shows a single enclosed bay (and user hasn't overridden with a large lot size),
    # report 1 car bay capacity accurately rather than applying default 1500 sq.ft.
    is_single_bay = bool(calculated_dims and calculated_dims.get("is_single_slot"))
    explicit_large_area = bool(req.area_user_provided and req.approx_area_sqft and req.approx_area_sqft >= 400)

    if is_single_bay and not explicit_large_area:
        area = float(calculated_dims.get("calculated_area_sqft") or 162.0)
        area_source = f"Single-Bay Vision Estimate ({calculated_dims['length_ft']}ft x {calculated_dims['width_ft']}ft)"
        car_capacity = 1
        bike_capacity = 2
    else:
        if req.approx_area_sqft and req.approx_area_sqft > 0:
            area = float(req.approx_area_sqft)
            area_source = "User Provided"
        elif calculated_dims and calculated_dims.get("calculated_area_sqft"):
            area = float(calculated_dims["calculated_area_sqft"])
            area_source = f"Single-Shot Estimate ({calculated_dims['length_ft']}ft x {calculated_dims['width_ft']}ft)"
        else:
            area = 1500.0
            area_source = "Default Estimate"

        car_capacity = max(1, int((area * 0.70) / 230))
        bike_capacity = max(2, int((area * 0.25) / 35))

    monthly_rev = int((car_capacity * 25 * 8 * 26) + (bike_capacity * 10 * 8 * 26))

    sec_avg = None
    four_sec_scores = None
    if four_sections_data:
        four_sec_scores = {
            k: four_sections_data[k]["score"]
            for k in ("sanitation", "lighting", "security_from_rain", "other")
        }
        sec_avg = round(sum(four_sec_scores.values()) / 4.0, 1)
        score = int(round((score * 0.55) + (sec_avg * 0.45)))

    # Overall Verdict
    final_score = max(35, min(98, score))

    score_breakdown = {
        "base_score": 100,
        "vision_composite": vision_composite_score,
        "after_vision_score": after_vision_score,
        "adjustments": score_adjustments,
        "site_factor_score": site_factor_score,
        "four_section_scores": four_sec_scores,
        "four_section_avg": sec_avg,
        "site_weight_pct": 55 if sec_avg is not None else 100,
        "section_weight_pct": 45 if sec_avg is not None else 0,
        "raw_blended_score": score,
        "final_score": final_score,
        "admin_threshold": 70,
    }
    if final_score >= 85:
        verdict = "Highly Recommended"
    elif final_score >= 70:
        verdict = "Feasible & Commercial Ready"
    elif final_score >= 50:
        verdict = "Feasible with Minor Improvements"
    else:
        verdict = "Requires Major Structural Upgrades"

    detected_summary = {
        "road_access_width": road,
        "surface_condition": surface,
        "hill_slope_angle": slope,
        "lighting_night_safety": light,
        "security_fencing": fencing,
        "water_drainage": drain,
    }

    return {
        "score": final_score,
        "verdict": verdict,
        "computed_area_sqft": area,
        "area_source": area_source,
        "car_capacity": car_capacity,
        "bike_capacity": bike_capacity,
        "monthly_revenue": monthly_rev,
        "factors": factors,
        "recommendations": recommendations,
        "ai_vision_models": ai_vision_data,
        "four_sections": four_sections_data,
        "detected_attributes": detected_summary,
        "score_breakdown": score_breakdown,
        "model_training": training_report,
    }

@router.post("/validate-land-image")
def validate_land_image(req: ValidateLandImageRequest):
    """Validates whether the uploaded image depicts a parking space, garage, or plot."""
    try:
        from ml_pipeline.parking_evaluator import ParkingSpaceEvaluator
        evaluator = ParkingSpaceEvaluator.get_instance()
        return evaluator.validate_parking_space_image(req.image_data)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Image validation error: {str(e)}"
        )

@router.post("/train-land-image")
def train_model_on_uploaded_land_image(req: TrainLandImageRequest):
    """
    Incrementally trains (fine-tunes) the 4-section Land Assessment CNN
    (Sanitation, Lighting, Security from Rain, Other) directly when a user uploads an image.
    """
    try:
        _ensure_valid_parking_image(req.image_data)
        from ml_pipeline.land_4section_model import Land4SectionEvaluator
        evaluator = Land4SectionEvaluator.get_instance()
        site_attrs = {
            k: v for k, v in {
                "road_access_width": req.road_access_width,
                "surface_condition": req.surface_condition,
                "hill_slope_angle": req.hill_slope_angle,
                "lighting_night_safety": req.lighting_night_safety,
                "security_fencing": req.security_fencing,
                "water_drainage": req.water_drainage,
            }.items() if v
        }
        train_res = evaluator.train_on_uploaded_image(
            req.image_data,
            site_attrs=site_attrs,
            epochs=req.epochs or 5,
        )
        preview_sections = evaluator.predict_four_sections(req.image_data, site_attrs=site_attrs)
        return {
            "status": "success",
            "message": "4-Section AI model trained on uploaded land image.",
            "training": train_res,
            "preview_four_sections": preview_sections,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Model training error: {str(e)}"
        )

@router.post("/evaluate-land")
def evaluate_land_for_parking(req: LandAssessmentRequest, db: Session = Depends(get_db)):
    analysis = evaluate_parking_feasibility(req)
    detected = analysis.get("detected_attributes") or {}

    assessment = LandAssessment(
        land_title=(req.land_title or "Parking Space Assessment").strip(),
        locality=(req.locality or "Aizawl").strip(),
        address=(req.address or "Uploaded Site").strip(),
        owner_name=req.owner_name or "Land Owner",
        contact_phone=req.contact_phone or "",
        approx_area_sqft=analysis.get("computed_area_sqft") or req.approx_area_sqft,
        image_url=req.image_url,
        overall_score=analysis["score"],
        viability_verdict=analysis["verdict"],
        estimated_capacity_cars=analysis["car_capacity"],
        estimated_capacity_bikes=analysis["bike_capacity"],
        estimated_monthly_revenue=analysis["monthly_revenue"],
        surface_condition=detected.get("surface_condition") or req.surface_condition,
        road_access_width=detected.get("road_access_width") or req.road_access_width,
        hill_slope_angle=detected.get("hill_slope_angle") or req.hill_slope_angle,
        lighting_night_safety=detected.get("lighting_night_safety") or req.lighting_night_safety,
        security_fencing=detected.get("security_fencing") or req.security_fencing,
        water_drainage=detected.get("water_drainage") or req.water_drainage,
        factors_analysis=analysis["factors"],
        recommendations=analysis["recommendations"],
        created_at=datetime.utcnow()
    )
    
    db.add(assessment)
    db.commit()
    db.refresh(assessment)
    
    assessment_dict = assessment.to_dict()
    assessment_dict["four_sections"] = analysis.get("four_sections")
    assessment_dict["detected_attributes"] = detected
    assessment_dict["score_breakdown"] = analysis.get("score_breakdown")
    assessment_dict["ai_vision_models"] = analysis.get("ai_vision_models")
    assessment_dict["model_training"] = analysis.get("model_training")
    assessment_dict["computed_area_sqft"] = analysis.get("computed_area_sqft")
    assessment_dict["area_source"] = analysis.get("area_source")

    return {
        "message": "Land assessment completed successfully!",
        "assessment": assessment_dict
    }

@router.get("/land-assessments")
def get_all_land_assessments(db: Session = Depends(get_db)):
    items = db.query(LandAssessment).order_by(LandAssessment.created_at.desc()).all()
    return {
        "total": len(items),
        "assessments": [item.to_dict() for item in items]
    }


LOCALITY_FALLBACK_COORDS = {
    "dawrpui": (23.7315, 92.7179),
    "zarkawt": (23.7378, 92.7153),
    "khatla": (23.7196, 92.7145),
    "chanmari": (23.7460, 92.7230),
    "mission veng": (23.7140, 92.7225),
    "bawngkawn": (23.7582, 92.7351),
    "dinthar": (23.7361, 92.7118),
    "tuikual": (23.7290, 92.7110),
    "kulikawn": (23.7105, 92.7245),
    "ramhlun": (23.7508, 92.7270),
}


class SubmitVerificationRequest(BaseModel):
    land_title: str
    locality: str
    address: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    owner_name: Optional[str] = None
    contact_phone: Optional[str] = None


class AdminVerificationDecisionRequest(BaseModel):
    decision: str  # "APPROVED" or "REJECTED"
    admin_notes: Optional[str] = ""
    hourly_rate: Optional[float] = 25.0


@router.post("/land-assessments/{assessment_id}/submit-verification")
def submit_land_for_admin_verification(
    assessment_id: int,
    req: SubmitVerificationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = db.query(LandAssessment).filter(LandAssessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Land assessment record not found")

    if (assessment.overall_score or 0) < 70:
        raise HTTPException(
            status_code=400,
            detail=f"Overall score must be 70 or above to send to Admin for verification (current score: {assessment.overall_score}).",
        )

    title = req.land_title.strip()
    locality = req.locality.strip() or "Aizawl"
    address = req.address.strip()
    if not title or not address:
        raise HTTPException(status_code=400, detail="Location title and full address are required for admin verification.")

    lat = req.latitude
    lng = req.longitude
    if lat is None or lng is None:
        fallback_lat, fallback_lng = LOCALITY_FALLBACK_COORDS.get(locality.lower(), (23.7271, 92.7176))
        lat = lat if lat is not None else fallback_lat
        lng = lng if lng is not None else fallback_lng

    assessment.land_title = title
    assessment.locality = locality
    assessment.address = address
    assessment.latitude = float(lat)
    assessment.longitude = float(lng)
    assessment.owner_name = (req.owner_name or "").strip() or current_user.full_name
    assessment.contact_phone = (req.contact_phone or "").strip() or current_user.phone

    assessment.submitted_for_verification = True
    assessment.verification_status = "PENDING"
    assessment.submitted_at = datetime.utcnow()

    db.commit()
    db.refresh(assessment)

    return {
        "message": "Submitted image and location to Admin for verification.",
        "assessment": assessment.to_dict(),
    }


@router.get("/admin/verifications")
def get_admin_verification_queue(
    status_filter: Optional[str] = "ALL",
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    all_submitted = (
        db.query(LandAssessment)
        .filter(LandAssessment.submitted_for_verification == True)
        .order_by(LandAssessment.submitted_at.desc(), LandAssessment.created_at.desc())
        .all()
    )

    counts = {
        "total": len(all_submitted),
        "pending": sum(1 for x in all_submitted if (x.verification_status or "PENDING") == "PENDING"),
        "approved": sum(1 for x in all_submitted if x.verification_status == "APPROVED"),
        "rejected": sum(1 for x in all_submitted if x.verification_status == "REJECTED"),
    }

    sf = (status_filter or "ALL").upper()
    if sf in ("PENDING", "APPROVED", "REJECTED"):
        filtered = [x.to_dict() for x in all_submitted if (x.verification_status or "PENDING") == sf]
    else:
        filtered = [x.to_dict() for x in all_submitted]

    return {
        "admin": admin_user.full_name,
        "counts": counts,
        "verifications": filtered,
    }


@router.post("/admin/verifications/{assessment_id}/decision")
def decide_admin_verification(
    assessment_id: int,
    req: AdminVerificationDecisionRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    decision = req.decision.strip().upper()
    if decision not in ("APPROVED", "REJECTED"):
        raise HTTPException(status_code=400, detail="Decision must be APPROVED or REJECTED.")

    assessment = db.query(LandAssessment).filter(LandAssessment.id == assessment_id).first()
    if not assessment or not assessment.submitted_for_verification:
        raise HTTPException(status_code=404, detail="Submitted verification request not found.")

    previous_status = assessment.verification_status
    assessment.verification_status = decision
    assessment.admin_notes = (req.admin_notes or "").strip()
    assessment.verified_at = datetime.utcnow()
    assessment.verified_by = admin_user.full_name

    published_location = None
    if decision == "APPROVED" and previous_status != "APPROVED":
        existing_loc = db.query(ParkingLocation).filter(ParkingLocation.name == assessment.land_title).first()
        if not existing_loc:
            cars = max(1, int(assessment.estimated_capacity_cars or 1))
            bikes = max(0, int(assessment.estimated_capacity_bikes or 2))
            total_slots = cars + bikes
            lat = assessment.latitude or 23.7271
            lng = assessment.longitude or 92.7176
            loc = ParkingLocation(
                name=assessment.land_title,
                locality=assessment.locality,
                address=assessment.address,
                city="Aizawl",
                state="Mizoram",
                latitude=lat,
                longitude=lng,
                hourly_rate=float(req.hourly_rate or 25.0),
                total_slots=total_slots,
                available_slots=total_slots,
                booked_slots=0,
                occupied_slots=0,
                status="Available",
                vehicle_types="Car, Two-Wheeler",
                image_tag="verified",
                features=f"Admin Verified, {assessment.surface_condition or 'Paved'}, {assessment.lighting_night_safety or 'Lit'}",
            )
            db.add(loc)
            db.flush()
            for i in range(1, cars + 1):
                db.add(ParkingSlot(location_id=loc.id, slot_number=f"V-C{i:02d}", slot_type="Car", floor="Ground Floor", status="empty"))
            for j in range(1, bikes + 1):
                db.add(ParkingSlot(location_id=loc.id, slot_number=f"V-B{j:02d}", slot_type="Bike", floor="Two-Wheeler Bay", status="empty"))
            published_location = loc.id

    db.commit()
    db.refresh(assessment)

    return {
        "message": f"Plot {decision.lower()} by admin ({admin_user.full_name}).",
        "assessment": assessment.to_dict(),
        "published_location_id": published_location,
    }

class ImageEvaluationRequest(BaseModel):
    image_data: Optional[str] = None
    approx_area_sqft: Optional[float] = 1200.0

@router.post("/evaluate-ai")
def evaluate_parking_ai(req: ImageEvaluationRequest):
    """
    Evaluates parking land using fine-tuned YOLO (detection), U-Net (segmentation),
    and Lighting Analysis (illumination safety classifier).
    """
    try:
        if req.image_data:
            _ensure_valid_parking_image(req.image_data)
        from ml_pipeline.parking_evaluator import ParkingSpaceEvaluator
        evaluator = ParkingSpaceEvaluator.get_instance()
        input_data = req.image_data if req.image_data else "ml_pipeline/datasets/lot_day_1.jpg"
        result = evaluator.evaluate_parking_image(input_data)
        
        # Scale revenue and capacity by area if provided
        if req.approx_area_sqft:
            area_slots = max(1, int(req.approx_area_sqft / 240))
            result["yolo_evaluation"]["area_adjusted_capacity"] = area_slots
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI Vision Evaluation error: {str(e)}"
        )



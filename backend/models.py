from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from datetime import datetime
from database import Base
from werkzeug.security import generate_password_hash, check_password_hash

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    phone = Column(String(25), nullable=False)
    role = Column(String(30), default="driver")
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    def set_password(self, password: str):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "phone": self.phone,
            "role": self.role,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

class ParkingLocation(Base):
    __tablename__ = "parking_locations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    locality = Column(String(100), nullable=False)
    address = Column(String(255), nullable=False)
    city = Column(String(50), default="Aizawl")
    state = Column(String(50), default="Mizoram")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    hourly_rate = Column(Float, default=20.0)
    total_slots = Column(Integer, default=20)
    available_slots = Column(Integer, default=10)
    booked_slots = Column(Integer, default=5)
    occupied_slots = Column(Integer, default=5)
    status = Column(String(30), default="Available") # Available, Full, Limited, Maintenance
    vehicle_types = Column(String(100), default="Car, Two-Wheeler")
    image_tag = Column(String(50), default="parking")
    features = Column(String(255), default="CCTV, Security Guard, Covered Parking")
    created_at = Column(DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "locality": self.locality,
            "address": self.address,
            "city": self.city,
            "state": self.state,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "hourly_rate": self.hourly_rate,
            "total_slots": self.total_slots,
            "available_slots": self.available_slots,
            "booked_slots": self.booked_slots,
            "occupied_slots": self.occupied_slots,
            "status": self.status,
            "vehicle_types": [vt.strip() for vt in self.vehicle_types.split(",")] if self.vehicle_types else [],
            "image_tag": self.image_tag,
            "features": [f.strip() for f in self.features.split(",")] if self.features else [],
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

class ParkingSlot(Base):
    __tablename__ = "parking_slots"

    id = Column(Integer, primary_key=True, index=True)
    location_id = Column(Integer, ForeignKey("parking_locations.id", ondelete="CASCADE"), nullable=False)
    slot_number = Column(String(20), nullable=False)
    slot_type = Column(String(30), default="Car") # Car, Bike, EV
    floor = Column(String(20), default="Ground Floor")
    status = Column(String(20), default="empty") # empty (available), booked (reserved), filled (occupied)
    booked_by_user_id = Column(Integer, nullable=True)
    booked_at = Column(DateTime, nullable=True)
    vehicle_number = Column(String(30), nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "location_id": self.location_id,
            "slot_number": self.slot_number,
            "slot_type": self.slot_type,
            "floor": self.floor,
            "status": self.status,
            "booked_by_user_id": self.booked_by_user_id,
            "booked_at": self.booked_at.isoformat() if self.booked_at else None,
            "vehicle_number": self.vehicle_number
        }

class BookingHistory(Base):
    __tablename__ = "booking_history"

    id = Column(Integer, primary_key=True, index=True)
    booking_reference = Column(String(50), unique=True, index=True)
    user_id = Column(Integer, nullable=True)
    user_name = Column(String(120), nullable=True)
    slot_id = Column(Integer, nullable=False)
    slot_number = Column(String(20), nullable=False)
    slot_type = Column(String(30), default="Car")
    floor = Column(String(50), default="Ground Floor")
    location_id = Column(Integer, nullable=False)
    location_name = Column(String(150), nullable=False)
    locality = Column(String(100), nullable=False)
    address = Column(String(255), nullable=True)
    vehicle_number = Column(String(30), nullable=False)
    hourly_rate = Column(Float, default=25.0)
    total_amount = Column(Float, default=50.0)
    duration_hours = Column(Integer, default=2)
    status = Column(String(30), default="ACTIVE") # ACTIVE, COMPLETED, CANCELLED
    booked_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "booking_reference": self.booking_reference,
            "user_id": self.user_id,
            "user_name": self.user_name,
            "slot_id": self.slot_id,
            "slot_number": self.slot_number,
            "slot_type": self.slot_type,
            "floor": self.floor,
            "location_id": self.location_id,
            "location_name": self.location_name,
            "locality": self.locality,
            "address": self.address,
            "vehicle_number": self.vehicle_number,
            "hourly_rate": self.hourly_rate,
            "total_amount": self.total_amount,
            "duration_hours": self.duration_hours,
            "status": self.status,
            "booked_at": self.booked_at.isoformat() if self.booked_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None
        }

class LandAssessment(Base):
    __tablename__ = "land_assessments"

    id = Column(Integer, primary_key=True, index=True)
    land_title = Column(String(150), nullable=False)
    locality = Column(String(100), nullable=False)
    address = Column(String(255), nullable=False)
    owner_name = Column(String(120), nullable=True)
    contact_phone = Column(String(30), nullable=True)
    approx_area_sqft = Column(Float, default=1200.0)
    image_url = Column(Text, nullable=True) # Data URL or filename
    overall_score = Column(Integer, default=75) # 0 to 100
    viability_verdict = Column(String(50), default="Feasible") # Highly Recommended, Feasible, Requires Improvements, Unsuitable
    estimated_capacity_cars = Column(Integer, default=4)
    estimated_capacity_bikes = Column(Integer, default=8)
    estimated_monthly_revenue = Column(Float, default=18000.0)
    surface_condition = Column(String(50), default="Paved Concrete") # Paved Concrete, Asphalt, Gravel, Unpaved / Dirt
    road_access_width = Column(String(50), default="Double Lane (> 16 ft)") # Double Lane, Single Lane Hill Road, Narrow Alley
    hill_slope_angle = Column(String(50), default="Gentle (0-10 deg)") # Flat/Gentle, Moderate Slope, Steep Terrain
    lighting_night_safety = Column(String(50), default="Moderate Streetlight")
    security_fencing = Column(String(50), default="Partial Fencing")
    water_drainage = Column(String(50), default="Adequate Drainage")
    factors_analysis = Column(JSON, nullable=True)
    recommendations = Column(JSON, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    submitted_for_verification = Column(Boolean, default=False)
    verification_status = Column(String(30), default="NOT_SUBMITTED") # NOT_SUBMITTED, PENDING, APPROVED, REJECTED
    admin_notes = Column(Text, nullable=True)
    submitted_at = Column(DateTime, nullable=True)
    verified_at = Column(DateTime, nullable=True)
    verified_by = Column(String(120), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "land_title": self.land_title,
            "locality": self.locality,
            "address": self.address,
            "owner_name": self.owner_name,
            "contact_phone": self.contact_phone,
            "approx_area_sqft": self.approx_area_sqft,
            "image_url": self.image_url,
            "overall_score": self.overall_score,
            "viability_verdict": self.viability_verdict,
            "estimated_capacity_cars": self.estimated_capacity_cars,
            "estimated_capacity_bikes": self.estimated_capacity_bikes,
            "estimated_monthly_revenue": self.estimated_monthly_revenue,
            "surface_condition": self.surface_condition,
            "road_access_width": self.road_access_width,
            "hill_slope_angle": self.hill_slope_angle,
            "lighting_night_safety": self.lighting_night_safety,
            "security_fencing": self.security_fencing,
            "water_drainage": self.water_drainage,
            "factors_analysis": self.factors_analysis or [],
            "recommendations": self.recommendations or [],
            "latitude": self.latitude,
            "longitude": self.longitude,
            "submitted_for_verification": bool(self.submitted_for_verification),
            "verification_status": self.verification_status or "NOT_SUBMITTED",
            "admin_notes": self.admin_notes,
            "submitted_at": self.submitted_at.isoformat() if self.submitted_at else None,
            "verified_at": self.verified_at.isoformat() if self.verified_at else None,
            "verified_by": self.verified_by,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Car,
  Bike,
  Zap,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  ChevronRight,
  X,
  Compass,
  ArrowLeft,
  Sparkles,
  Navigation,
  Crosshair,
  Sliders,
  User,
  LogIn,
  UserPlus,
  LogOut,
  Building2,
  ShieldCheck
} from 'lucide-react';
import {
  fetchAizawlLocations,
  bookSlotApi,
  cancelBookingApi
} from '../../services/parkingService';
import ParkingMap from './ParkingMap';
import { MIZORAM_LOCATIONS } from './mizoramLocations';
import './ParkingFinder.css';

// Pre-defined popular landmark coordinates across Aizawl
const AIZAWL_LANDMARKS = [
  { name: 'Dawrpui / Bara Bazar (City Center)', locality: 'Dawrpui', lat: 23.7315, lng: 92.7179, address: 'Bara Bazar, Dawrpui, Aizawl' },
  { name: 'Zarkawt Traffic Point', locality: 'Zarkawt', lat: 23.7378, lng: 92.7153, address: 'Sikulpuikawn Junction, Zarkawt, Aizawl' },
  { name: 'Khatla Secretariat Complex', locality: 'Khatla', lat: 23.7196, lng: 92.7145, address: 'New Secretariat Road, Khatla, Aizawl' },
  { name: 'Chanmari West (YMA Hall)', locality: 'Chanmari', lat: 23.7460, lng: 92.7230, address: 'Chanmari West, Aizawl' },
  { name: 'Mission Veng Synod & Hospital', locality: 'Mission Veng', lat: 23.7140, lng: 92.7225, address: 'Hospital Road, Mission Veng, Aizawl' },
  { name: 'Bawngkawn Junction', locality: 'Bawngkawn', lat: 23.7582, lng: 92.7351, address: 'Highway Junction, Bawngkawn, Aizawl' },
];

export default function ParkingFinder({
  onNavigateBack,
  onNavigateToHistory,
  onNavigateToLand,
  onNavigateToAdmin,
  currentUser,
  onNavigateToLogin,
  onNavigateToRegister,
  onLogout
}) {
  // Location selection state: user must specify their location first
  const [userLocation, setUserLocation] = useState(null);
  const [locationInput, setLocationInput] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Default radius set to 0.2 km (200 meters)
  const [searchRadius, setSearchRadius] = useState(0.2); // in km (0.2 = 200m)

  // Locations & loading state
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, EMPTY, BOOKED, FILLED
  const [vehicleFilter, setVehicleFilter] = useState('ALL'); // ALL, Car, Bike, EV
  const [selectedLocation, setSelectedLocation] = useState(null);

  // Booking modal
  const [bookingModal, setBookingModal] = useState({ open: false, slot: null });
  const [vehicleNumberInput, setVehicleNumberInput] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Load locations based on selected user location within searchRadius
  const loadNearbyLocations = async (locCoords, radius = searchRadius) => {
    if (!locCoords) return;
    try {
      setLoading(true);
      setLocationError('');
      const data = await fetchAizawlLocations('', locCoords.lat, locCoords.lng, radius);
      setLocations(data);
      if (data && data.length > 0) {
        setSelectedLocation(data[0]);
      } else {
        setSelectedLocation(null);
      }
    } catch (err) {
      console.error('Failed to load nearby parking places:', err);
      setLocationError('Unable to fetch parking locations right now.');
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch when radius or userLocation changes
  useEffect(() => {
    if (userLocation) {
      loadNearbyLocations(userLocation, searchRadius);
    }
  }, [userLocation, searchRadius]);

  // Handle GPS / Current Location Request
  const handleUseCurrentLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsLoading(false);
        const { latitude, longitude } = position.coords;
        const newLoc = {
          name: 'My GPS Location',
          address: `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`,
          lat: latitude,
          lng: longitude
        };
        setUserLocation(newLoc);
        setLocationInput('My Current GPS Location');
      },
      (err) => {
        setGpsLoading(false);
        console.warn('GPS error, using default Dawrpui landmark:', err);
        // Fallback gracefully to default Aizawl hub with clear friendly message
        const defaultLoc = AIZAWL_LANDMARKS[0];
        setUserLocation(defaultLoc);
        setLocationInput(defaultLoc.name);
        setLocationError('Could not detect GPS coordinates. Selected Dawrpui / Bara Bazar as your center point.');
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  // Dropdown suggestions state for Mizoram search
  const [showDropdown, setShowDropdown] = useState(false);

  // Compute matching locations in Mizoram whenever user types
  const matchingSuggestions = React.useMemo(() => {
    if (!locationInput.trim()) return [];
    const q = locationInput.toLowerCase().trim();
    return MIZORAM_LOCATIONS.filter(
      (loc) =>
        loc.name.toLowerCase().includes(q) ||
        loc.locality.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q) ||
        (loc.district && loc.district.toLowerCase().includes(q))
    );
  }, [locationInput]);

  // Handle selection from predefined landmarks or search suggestions
  const handleSelectLandmark = (landmark) => {
    setLocationError('');
    setUserLocation(landmark);
    setLocationInput(landmark.name);
    setShowDropdown(false);

    // If outside Aizawl city (e.g., Lunglei, Champhai, Lengpui, Kolasib), widen radius automatically to show results
    if (landmark.district && landmark.district !== 'Aizawl') {
      setSearchRadius(2.0);
    }
  };

  // Handle manual input search for landmark
  const handleLocationSubmit = (e) => {
    e.preventDefault();
    if (!locationInput.trim()) return;

    // Search matches in all Mizoram locations first
    const q = locationInput.toLowerCase().trim();
    const match = MIZORAM_LOCATIONS.find(
      (lm) =>
        lm.name.toLowerCase().includes(q) ||
        lm.locality.toLowerCase().includes(q) ||
        lm.address.toLowerCase().includes(q) ||
        (lm.district && lm.district.toLowerCase().includes(q))
    );

    if (match) {
      handleSelectLandmark(match);
    } else {
      // Fallback: create custom location marker in Mizoram
      const customLoc = {
        name: locationInput,
        address: `${locationInput}, Mizoram`,
        lat: 23.7315 + (Math.random() - 0.5) * 0.015,
        lng: 92.7179 + (Math.random() - 0.5) * 0.015
      };
      setUserLocation(customLoc);
      setShowDropdown(false);
    }
  };

  const filteredLocations = locations.filter((loc) => {
    const matchesSearch =
      loc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loc.locality.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loc.address.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const getFilteredSlots = (slots = []) => {
    return slots.filter((slot) => {
      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'EMPTY' && slot.status === 'empty') ||
        (statusFilter === 'BOOKED' && slot.status === 'booked') ||
        (statusFilter === 'FILLED' && slot.status === 'filled');

      const matchVehicle =
        vehicleFilter === 'ALL' ||
        (vehicleFilter === 'Car' && slot.slot_type === 'Car') ||
        (vehicleFilter === 'Bike' && slot.slot_type === 'Bike') ||
        (vehicleFilter === 'EV' && slot.slot_type === 'EV');

      return matchStatus && matchVehicle;
    });
  };

  const handleOpenBooking = (slot) => {
    if (slot.status !== 'empty') return;
    setBookingModal({ open: true, slot });
    setVehicleNumberInput('');
    setFeedback({ type: '', message: '' });
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!vehicleNumberInput.trim()) {
      setFeedback({ type: 'error', message: 'Please enter your vehicle registration number (e.g. MZ-01-A-1234)' });
      return;
    }

    try {
      setBookingLoading(true);
      const res = await bookSlotApi(
        bookingModal.slot.id,
        vehicleNumberInput.trim(),
        currentUser?.id || null
      );
      setFeedback({ type: 'success', message: res.message || 'Slot reserved successfully!' });
      
      // Refresh current location and list
      await loadNearbyLocations(userLocation, searchRadius);
      setTimeout(() => {
        setBookingModal({ open: false, slot: null });
        setFeedback({ type: '', message: '' });
      }, 1400);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to book slot' });
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelBooking = async (slotId) => {
    if (!window.confirm('Are you sure you want to release / cancel this booking?')) return;
    try {
      await cancelBookingApi(slotId);
      await loadNearbyLocations(userLocation, searchRadius);
    } catch (err) {
      alert(err.message || 'Error releasing slot');
    }
  };

  // Summary counts for filtered nearby places
  const totalEmpty = locations.reduce((sum, l) => sum + (l.available_slots || 0), 0);
  const totalBooked = locations.reduce((sum, l) => sum + (l.booked_slots || 0), 0);
  const totalFilled = locations.reduce((sum, l) => sum + (l.occupied_slots || 0), 0);

  return (
    <div className="aizawl-finder-container">
      {/* Top Header & Navigation */}
      <header className="aizawl-header">
        <div className="header-branding">
          <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {onNavigateBack && (
                <button className="back-nav-btn" onClick={onNavigateBack} title="Back">
                  <ArrowLeft size={18} />
                  <span>Back</span>
                </button>
              )}
              <div className="city-pill">
                <Compass size={16} className="city-icon" />
                <span>AIZAWL, MIZORAM</span>
              </div>
            </div>

            <div className="header-nav-actions" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {onNavigateToHistory && (
                <button
                  type="button"
                  onClick={onNavigateToHistory}
                  className="subnav-btn btn-history"
                >
                  <Clock size={15} />
                  <span>My Bookings</span>
                </button>
              )}

              {onNavigateToLand && (
                <button
                  type="button"
                  onClick={onNavigateToLand}
                  className="subnav-btn btn-land"
                >
                  <Sparkles size={15} />
                  <span>Rent Land as Parking</span>
                </button>
              )}

              {currentUser?.role === 'admin' && onNavigateToAdmin && (
                <button
                  type="button"
                  onClick={onNavigateToAdmin}
                  className="subnav-btn btn-history"
                  style={{ borderColor: '#2563eb', color: '#1d4ed8' }}
                >
                  <ShieldCheck size={15} />
                  <span>Admin Panel</span>
                </button>
              )}

              {/* Authentication Status: Sign Up / Login or User Badge */}
              {currentUser ? (
                <div className="user-profile-badge" title={currentUser.email || currentUser.full_name}>
                  <div className="user-avatar-icon">
                    <User size={15} />
                  </div>
                  <span className="user-profile-name">
                    {currentUser.full_name || currentUser.name || 'User'}
                  </span>
                  {onLogout && (
                    <button
                      type="button"
                      className="user-logout-btn"
                      onClick={onLogout}
                      title="Log Out"
                      aria-label="Log Out"
                    >
                      <LogOut size={14} />
                    </button>
                  )}
                </div>
              ) : (
                <div className="auth-buttons-group">
                  <button
                    type="button"
                    onClick={onNavigateToLogin || onNavigateBack}
                    className="subnav-btn btn-auth-login"
                  >
                    <LogIn size={15} />
                    <span>Login</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateToRegister || onNavigateBack}
                    className="subnav-btn btn-auth-signup"
                  >
                    <UserPlus size={15} />
                    <span>Sign Up</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <h1 className="finder-title">Smart Vehicle Parking Finder</h1>
          <p className="finder-subtitle">
            Enter your current location to discover available parking lots within <strong>1 km range</strong> on the interactive live map.
          </p>
        </div>
      </header>

      {/* LOCATION PROMPT CARD: Where are you right now? */}
      <section className="location-prompt-card">
        <div className="prompt-header">
          <div className="prompt-badge">
            <Navigation size={15} />
            <span>STEP 1: SET YOUR CURRENT LOCATION</span>
          </div>
          <h2>Where do you need parking near?</h2>
          <p>We'll show you only parking spaces within a <strong>{searchRadius} km radius</strong> of your selected spot.</p>
        </div>

        <form onSubmit={handleLocationSubmit} className="location-input-container">
          <div className="location-input-box">
            <MapPin size={20} className="pin-icon" />
            <input
              type="text"
              placeholder="Type any location, veng, town or landmark across Mizoram..."
              value={locationInput}
              onChange={(e) => {
                setLocationInput(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => {
                if (locationInput.trim()) setShowDropdown(true);
              }}
              className="location-text-input"
              autoComplete="off"
            />
            {locationInput && (
              <button
                type="button"
                className="clear-loc-btn"
                onClick={() => {
                  setLocationInput('');
                  setUserLocation(null);
                  setLocations([]);
                  setShowDropdown(false);
                }}
              >
                <X size={16} />
              </button>
            )}

            {/* LIVE AUTOCOMPLETE DROPDOWN - Every matching result across Mizoram */}
            {showDropdown && locationInput.trim().length > 0 && (
              <div className="mizoram-search-dropdown">
                <div className="dropdown-meta-header">
                  <span>Found {matchingSuggestions.length} matching locations in Mizoram</span>
                  <button
                    type="button"
                    className="dropdown-close-btn"
                    onClick={() => setShowDropdown(false)}
                  >
                    Close
                  </button>
                </div>

                {matchingSuggestions.length > 0 ? (
                  <div className="dropdown-scroll-list">
                    {matchingSuggestions.map((item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        className="mizoram-dropdown-item"
                        onClick={() => handleSelectLandmark(item)}
                      >
                        <div className="dropdown-item-icon">
                          <MapPin size={16} />
                        </div>
                        <div className="dropdown-item-info">
                          <div className="dropdown-item-title-row">
                            <span className="dropdown-item-name">{item.name}</span>
                            <span className="dropdown-item-district">{item.district || 'Mizoram'}</span>
                          </div>
                          <div className="dropdown-item-sub-row">
                            <span className="dropdown-item-category">{item.category}</span>
                            <span className="dropdown-item-address">{item.address}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="dropdown-empty-state">
                    <p>No exact preset found for "{locationInput}".</p>
                    <button
                      type="button"
                      className="use-custom-location-btn"
                      onClick={() => {
                        handleLocationSubmit({ preventDefault: () => {} });
                      }}
                    >
                      Search & Pin "{locationInput}" on Mizoram Map
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="gps-btn"
            onClick={handleUseCurrentLocation}
            disabled={gpsLoading}
          >
            <Crosshair size={18} className={gpsLoading ? 'spin' : ''} />
            <span>{gpsLoading ? 'Detecting GPS...' : 'Use My GPS'}</span>
          </button>

          <button type="submit" className="find-nearby-btn">
            <Search size={18} />
            <span>Find Nearby (200m)</span>
          </button>
        </form>

        {/* Quick-Pick Popular Landmarks */}
        <div className="quick-landmarks-row">
          <span className="quick-label">⚡ Quick Select Landmark:</span>
          <div className="landmark-chips">
            {AIZAWL_LANDMARKS.map((lm) => {
              const isActive = userLocation?.name === lm.name;
              return (
                <button
                  key={lm.name}
                  type="button"
                  className={`landmark-chip ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelectLandmark(lm)}
                >
                  <MapPin size={12} />
                  <span>{lm.locality}</span>
                </button>
              );
            })}
          </div>
        </div>

        {locationError && (
          <div className="loc-error-banner">
            <AlertTriangle size={16} />
            <span>{locationError}</span>
          </div>
        )}

        {/* Radius adjustment & Active Location Indicator */}
        {userLocation && (
          <div className="active-location-bar">
            <div className="active-loc-details">
              <span className="live-pulse-dot"></span>
              <div>
                <strong>Active Point:</strong> {userLocation.name}
                <span className="loc-subtext"> ({userLocation.address})</span>
              </div>
            </div>

            <div className="radius-selector">
              <span className="radius-label"><Sliders size={14} /> Radius:</span>
              <button
                type="button"
                className={`radius-btn ${searchRadius === 0.2 ? 'active' : ''}`}
                onClick={() => setSearchRadius(0.2)}
              >
                200m (Default)
              </button>
              <button
                type="button"
                className={`radius-btn ${searchRadius === 0.5 ? 'active' : ''}`}
                onClick={() => setSearchRadius(0.5)}
              >
                500m
              </button>
              <button
                type="button"
                className={`radius-btn ${searchRadius === 1.0 ? 'active' : ''}`}
                onClick={() => setSearchRadius(1.0)}
              >
                1 km
              </button>
              <button
                type="button"
                className={`radius-btn ${searchRadius === 2.0 ? 'active' : ''}`}
                onClick={() => setSearchRadius(2.0)}
              >
                2 km
              </button>
              <button
                type="button"
                className={`radius-btn ${searchRadius === 5.0 ? 'active' : ''}`}
                onClick={() => setSearchRadius(5.0)}
              >
                5 km
              </button>
              <button
                type="button"
                className={`radius-btn ${searchRadius === 100.0 ? 'active' : ''}`}
                onClick={() => setSearchRadius(100.0)}
              >
                All Mizoram
              </button>
            </div>
          </div>
        )}
      </section>

      {/* When no location is selected yet */}
      {!userLocation ? (
        <div className="awaiting-location-hero">
          <div className="hero-radar-icon">
            <Compass size={56} className="compass-pulse" />
          </div>
          <h3>Select your location to see parking nearby</h3>
          <p>
            Choose a popular Aizawl landmark above or click <strong>"Use My GPS"</strong> to reveal available parking spaces within <strong>200 meters</strong> on the clean live map.
          </p>
          <div className="quick-start-buttons">
            <button
              className="quick-pick-btn"
              onClick={() => handleSelectLandmark(AIZAWL_LANDMARKS[0])}
            >
              <MapPin size={16} />
              <span>Explore Dawrpui / Bara Bazar</span>
            </button>
            <button
              className="quick-pick-btn"
              onClick={() => handleSelectLandmark(AIZAWL_LANDMARKS[1])}
            >
              <MapPin size={16} />
              <span>Explore Zarkawt Hub</span>
            </button>
            <button
              className="quick-pick-btn"
              onClick={() => handleSelectLandmark(AIZAWL_LANDMARKS[2])}
            >
              <MapPin size={16} />
              <span>Explore Khatla Secretariat</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Interactive Uber-Style Map Visualizer */}
          <section className="map-section-container">
            <ParkingMap
              userLocation={userLocation}
              radiusKm={searchRadius}
              locations={locations}
              selectedLocation={selectedLocation}
              onSelectLocation={(loc) => setSelectedLocation(loc)}
            />
          </section>

          {/* Stats Bar */}
          <div className="stats-strip">
            <div className="stat-card empty-stat">
              <div className="stat-indicator-dot dot-empty"></div>
              <div>
                <span className="stat-num">{totalEmpty}</span>
                <span className="stat-label">Empty in {searchRadius < 1 ? `${Math.round(searchRadius * 1000)}m` : `${searchRadius}km`}</span>
              </div>
            </div>
            <div className="stat-card booked-stat">
              <div className="stat-indicator-dot dot-booked"></div>
              <div>
                <span className="stat-num">{totalBooked}</span>
                <span className="stat-label">Booked</span>
              </div>
            </div>
            <div className="stat-card filled-stat">
              <div className="stat-indicator-dot dot-filled"></div>
              <div>
                <span className="stat-num">{totalFilled}</span>
                <span className="stat-label">Occupied</span>
              </div>
            </div>
          </div>

          {/* Two-Column Responsive Layout: Left list of places, Right detailed interactive slot view */}
          <main className="finder-main-content">
            {/* Left Side: Parking Locations List */}
            <div className="locations-column">
              <div className="locations-column-header">
                <h3>
                  Places Within {searchRadius < 1 ? `${Math.round(searchRadius * 1000)} meters` : `${searchRadius} km`} ({filteredLocations.length})
                </h3>
                <button
                  className="refresh-btn"
                  onClick={() => loadNearbyLocations(userLocation, searchRadius)}
                  title="Refresh nearby hubs"
                >
                  <RefreshCw size={14} className={loading ? 'spin' : ''} />
                  <span>Refresh</span>
                </button>
              </div>

              {loading ? (
                <div className="loading-state">
                  <RefreshCw className="spin" size={28} />
                  <p>Searching parking lots within {searchRadius < 1 ? `${Math.round(searchRadius * 1000)}m` : `${searchRadius}km`} of {userLocation.name}...</p>
                </div>
              ) : filteredLocations.length === 0 ? (
                <div className="empty-results">
                  <AlertTriangle size={32} />
                  <h4>No parking places within {searchRadius < 1 ? `${Math.round(searchRadius * 1000)}m` : `${searchRadius}km`}</h4>
                  <p>Try widening the search radius or choose another Aizawl landmark.</p>
                  <button className="expand-radius-btn" onClick={() => setSearchRadius(0.5)}>
                    Search within 500m
                  </button>
                  <button className="expand-radius-btn" style={{ marginLeft: '8px', background: '#475569' }} onClick={() => setSearchRadius(1.0)}>
                    Search within 1 km
                  </button>
                </div>
              ) : (
                <div className="locations-list">
                  {filteredLocations.map((loc) => {
                    const isSelected = selectedLocation?.id === loc.id;
                    const availableCount = loc.available_slots || 0;
                    const bookedCount = loc.booked_slots || 0;
                    const filledCount = loc.occupied_slots || 0;
                    const distMeters = loc.distance_km !== undefined ? Math.round(loc.distance_km * 1000) : null;
                    const distText = distMeters !== null
                      ? distMeters >= 1000 ? `${loc.distance_km} km` : `${distMeters}m`
                      : '';

                    return (
                      <div
                        key={loc.id}
                        className={`location-card ${isSelected ? 'active-location' : ''}`}
                        onClick={() => setSelectedLocation(loc)}
                      >
                        <div className="loc-card-top">
                          <div className="loc-meta">
                            <span className="badge-locality">{loc.locality}</span>
                            {distText && (
                              <span className="badge-distance">
                                📍 {distText} away
                              </span>
                            )}
                            <span className={`status-badge-chip ${availableCount === 0 ? 'full' : availableCount <= 2 ? 'limited' : 'available'}`}>
                              {availableCount === 0 ? 'FULL' : `${availableCount} SLOTS OPEN`}
                            </span>
                          </div>
                          <h4 className="loc-name">{loc.name}</h4>
                          <p className="loc-address">
                            <MapPin size={14} /> {loc.address}
                          </p>
                        </div>

                        <div className="loc-quick-metrics">
                          <div className="mini-bar-slot">
                            <div className="mini-dot green"></div>
                            <span><strong>{availableCount}</strong> Empty</span>
                          </div>
                          <div className="mini-bar-slot">
                            <div className="mini-dot yellow"></div>
                            <span><strong>{bookedCount}</strong> Booked</span>
                          </div>
                          <div className="mini-bar-slot">
                            <div className="mini-dot red"></div>
                            <span><strong>{filledCount}</strong> Filled</span>
                          </div>
                          <div className="loc-price">₹{loc.hourly_rate}/hr</div>
                        </div>

                        <div className="loc-card-footer">
                          <div className="loc-features-preview">
                            {(loc.features || []).slice(0, 2).map((feat, i) => (
                              <span key={i} className="feat-chip">{feat}</span>
                            ))}
                          </div>
                          <ChevronRight size={18} className="chevron-icon" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Side: Detailed Slot Grid for Selected Location */}
            <div className="slots-detail-column">
              {selectedLocation ? (
                <div className="slots-detail-panel">
                  {/* Location Banner Header */}
                  <div className="selected-loc-header">
                    <div className="selected-loc-info">
                      <div className="selected-loc-badge">
                        <MapPin size={16} /> Aizawl - {selectedLocation.locality}
                        {selectedLocation.distance_km !== undefined && (
                          <span style={{ color: '#38bdf8', marginLeft: '0.5rem' }}>
                            ({selectedLocation.distance_km} km from you)
                          </span>
                        )}
                      </div>
                      <h2>{selectedLocation.name}</h2>
                      <p className="full-address">{selectedLocation.address}</p>

                      <div className="loc-amenities-row">
                        <span className="amenity-tag">Rate: ₹{selectedLocation.hourly_rate}/hour</span>
                        {(selectedLocation.features || []).map((f, i) => (
                          <span key={i} className="amenity-tag">✓ {f}</span>
                        ))}
                      </div>
                    </div>

                    <div className="selected-loc-capacity">
                      <div className="capacity-ring">
                        <span className="cap-number">{selectedLocation.available_slots}</span>
                        <span className="cap-text">Slots Left</span>
                      </div>
                      <div className="total-cap">out of {selectedLocation.total_slots} Total</div>
                    </div>
                  </div>

                  {/* Status Legend & Filter Tabs */}
                  <div className="slots-toolbar">
                    <div className="legend-items">
                      <div className="legend-item">
                        <span className="legend-color-box empty-box"></span>
                        <span><strong>Empty</strong> (Free to Park)</span>
                      </div>
                      <div className="legend-item">
                        <span className="legend-color-box booked-box"></span>
                        <span><strong>Booked</strong> (Reserved)</span>
                      </div>
                      <div className="legend-item">
                        <span className="legend-color-box filled-box"></span>
                        <span><strong>Filled</strong> (Parked)</span>
                      </div>
                    </div>

                    <div className="slot-filters-group">
                      {/* Status Filter */}
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="custom-select"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="EMPTY">🟢 Empty Slots</option>
                        <option value="BOOKED">🟡 Booked Slots</option>
                        <option value="FILLED">🔴 Filled Slots</option>
                      </select>

                      {/* Vehicle Type Filter */}
                      <select
                        value={vehicleFilter}
                        onChange={(e) => setVehicleFilter(e.target.value)}
                        className="custom-select"
                      >
                        <option value="ALL">All Vehicles</option>
                        <option value="Car">🚗 4-Wheeler (Car)</option>
                        <option value="Bike">🏍️ 2-Wheeler (Bike)</option>
                        <option value="EV">⚡ EV Charging</option>
                      </select>
                    </div>
                  </div>

                  {/* Slot Cards Grid */}
                  <div className="slots-grid-wrapper">
                    <div className="slots-grid-header">
                      <h4>Interactive Parking Bays</h4>
                      <span className="grid-instructions">
                        Click any <span className="highlight-empty">Empty slot</span> to reserve.
                      </span>
                    </div>

                    {getFilteredSlots(selectedLocation.slots).length === 0 ? (
                      <div className="no-slots-notice">
                        <AlertTriangle size={24} />
                        <span>No slots match the active status or vehicle type filter.</span>
                      </div>
                    ) : (
                      <div className="slots-grid">
                        {getFilteredSlots(selectedLocation.slots).map((slot) => {
                          const isFilled = slot.status === 'filled';
                          const isBooked = slot.status === 'booked';
                          const isEmpty = slot.status === 'empty';

                          return (
                            <div
                              key={slot.id}
                              className={`slot-card slot-${slot.status} ${isEmpty ? 'slot-interactive' : ''}`}
                              onClick={() => isEmpty && handleOpenBooking(slot)}
                            >
                              <div className="slot-header-row">
                                <span className="slot-id-tag">{slot.slot_number}</span>
                                <span className="slot-type-badge">
                                  {slot.slot_type === 'Car' && <Car size={13} />}
                                  {slot.slot_type === 'Bike' && <Bike size={13} />}
                                  {slot.slot_type === 'EV' && <Zap size={13} />}
                                  <span>{slot.slot_type}</span>
                                </span>
                              </div>

                              <div className="slot-visual-center">
                                {isFilled && (
                                  <div className="slot-status-content filled">
                                    <Car size={26} className="car-occupied-icon" />
                                    <span className="status-title">FILLED</span>
                                    {slot.vehicle_number && (
                                      <span className="vehicle-plate">{slot.vehicle_number}</span>
                                    )}
                                  </div>
                                )}

                                {isBooked && (
                                  <div className="slot-status-content booked">
                                    <Clock size={24} className="clock-reserved-icon" />
                                    <span className="status-title">ALREADY BOOKED</span>
                                    {slot.vehicle_number && (
                                      <span className="vehicle-plate booked-plate">{slot.vehicle_number}</span>
                                    )}
                                  </div>
                                )}

                                {isEmpty && (
                                  <div className="slot-status-content empty">
                                    <CheckCircle2 size={24} className="check-empty-icon" />
                                    <span className="status-title">EMPTY</span>
                                    <span className="action-hint">Tap to Park</span>
                                  </div>
                                )}
                              </div>

                              <div className="slot-footer-row">
                                <span className="slot-floor">{slot.floor}</span>
                                {isBooked && (
                                  <button
                                    className="quick-release-btn"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCancelBooking(slot.id);
                                    }}
                                    title="Cancel / Release this reservation"
                                  >
                                    Release
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="no-selection-placeholder">
                  <Compass size={48} />
                  <h3>Select a Parking Location</h3>
                  <p>Choose from the list on the left to inspect slots, empty bays, and booked spots.</p>
                </div>
              )}
            </div>
          </main>
        </>
      )}

      {/* Booking Modal */}
      {bookingModal.open && bookingModal.slot && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <div className="modal-title-group">
                <span className="modal-badge">RESERVE PARKING BAY</span>
                <h3>Slot {bookingModal.slot.slot_number}</h3>
              </div>
              <button
                className="close-modal-btn"
                onClick={() => setBookingModal({ open: false, slot: null })}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="modal-body">
              <div className="booking-summary-box">
                <div className="summary-row">
                  <span className="text-muted">Location:</span>
                  <strong>{selectedLocation?.name}</strong>
                </div>
                <div className="summary-row">
                  <span className="text-muted">Locality:</span>
                  <strong>{selectedLocation?.locality}, Aizawl</strong>
                </div>
                {selectedLocation?.distance_km !== undefined && (
                  <div className="summary-row">
                    <span className="text-muted">Distance:</span>
                    <strong style={{ color: '#38bdf8' }}>{selectedLocation.distance_km} km away</strong>
                  </div>
                )}
                <div className="summary-row">
                  <span className="text-muted">Slot Type:</span>
                  <strong>{bookingModal.slot.slot_type} ({bookingModal.slot.floor})</strong>
                </div>
                <div className="summary-row">
                  <span className="text-muted">Rate:</span>
                  <strong>₹{selectedLocation?.hourly_rate} / hr</strong>
                </div>
              </div>

              {feedback.message && (
                <div className={`feedback-banner ${feedback.type}`}>
                  {feedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                  <span>{feedback.message}</span>
                </div>
              )}

              <div className="input-group">
                <label htmlFor="vehicleNumberInput">Vehicle Registration Number *</label>
                <input
                  id="vehicleNumberInput"
                  type="text"
                  placeholder="e.g. MZ-01-A-4592"
                  value={vehicleNumberInput}
                  onChange={(e) => setVehicleNumberInput(e.target.value.toUpperCase())}
                  required
                  autoFocus
                />
                <span className="input-hint">Enter the registration number of the vehicle entering the bay.</span>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setBookingModal({ open: false, slot: null })}
                  disabled={bookingLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="confirm-booking-btn"
                  disabled={bookingLoading}
                >
                  {bookingLoading ? 'Reserving...' : 'Confirm Reservation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

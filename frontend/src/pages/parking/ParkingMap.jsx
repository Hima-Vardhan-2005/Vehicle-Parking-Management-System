import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

// Clean Uber-style dark car / user pin
const uberUserIcon = L.divIcon({
  className: 'uber-user-pin',
  html: `
    <div style="
      position: relative;
      width: 24px;
      height: 24px;
      background: #000000;
      border: 3px solid #ffffff;
      border-radius: 50%;
      box-shadow: 0 4px 14px rgba(0,0,0,0.45);
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="width: 8px; height: 8px; background: #22c55e; border-radius: 50%;"></div>
      <div style="
        position: absolute;
        top: -7px;
        left: -7px;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: 2px solid rgba(0, 0, 0, 0.25);
        animation: uberPulse 2s infinite ease-out;
      "></div>
    </div>
  `,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -14]
});

// Uber-style clean pill badge for parking places
const createUberParkingIcon = (loc, isSelected) => {
  const isFull = (loc.available_slots || 0) === 0;
  const availCount = loc.available_slots || 0;
  const isHighlighted = isSelected;

  return L.divIcon({
    className: 'uber-parking-pin',
    html: `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        cursor: pointer;
        transform: scale(${isHighlighted ? 1.15 : 1});
        transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      ">
        <div style="
          background: ${isHighlighted ? '#000000' : isFull ? '#ef4444' : '#111827'};
          color: #ffffff;
          padding: 5px 9px;
          border-radius: 20px;
          border: 2px solid ${isHighlighted ? '#3b82f6' : '#ffffff'};
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
          font-size: 11px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 5px;
          letter-spacing: -0.01em;
          white-space: nowrap;
        ">
          <span style="
            background: ${isFull ? '#991b1b' : '#22c55e'};
            width: 7px;
            height: 7px;
            border-radius: 50%;
            display: inline-block;
          "></span>
          <span>P</span>
          <span style="color: ${isFull ? '#fecaca' : '#86efac'};">${isFull ? 'Full' : `${availCount} spots`}</span>
          <span style="opacity: 0.6; font-size: 10px;">₹${loc.hourly_rate}</span>
        </div>
        <div style="
          width: 0;
          height: 0;
          border-left: 5px solid transparent;
          border-right: 5px solid transparent;
          border-top: 6px solid ${isHighlighted ? '#000000' : isFull ? '#ef4444' : '#111827'};
          margin-top: -1px;
        "></div>
      </div>
    `,
    iconSize: [80, 36],
    iconAnchor: [40, 36],
    popupAnchor: [0, -36]
  });
};

export default function ParkingMap({
  userLocation,
  radiusKm = 0.2, // 200 meters default
  locations = [],
  selectedLocation,
  onSelectLocation
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const circleRef = useRef(null);
  const userMarkerRef = useRef(null);

  // Initialize Uber-style minimalist map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const initialLat = userLocation?.lat || 23.7315;
      const initialLng = userLocation?.lng || 92.7179;

      const map = L.map(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: 17, // Closer street-level zoom for 200m
        zoomControl: true,
        attributionControl: false
      });

      // Standard 100% Free OpenStreetMap tile server
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        userMarkerRef.current = null;
        circleRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, []);

  // Update center, user pin, and radius zone (200m)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !userLocation) return;

    const { lat, lng } = userLocation;

    // User location marker
    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([lat, lng]);
    } else {
      userMarkerRef.current = L.marker([lat, lng], { icon: uberUserIcon })
        .addTo(map)
        .bindPopup(`
          <div style="font-family: inherit; font-size: 13px; line-height: 1.4;">
            <strong style="color: #000000;">📍 Pickup / Location</strong>
            <p style="margin: 3px 0 0; color: #475569;">${userLocation.name || 'Your location'}</p>
          </div>
        `);
    }

    // Radius circle (e.g. 200 meters = 0.2 km * 1000)
    const radiusMeters = Math.round((radiusKm || 0.2) * 1000);
    if (circleRef.current) {
      circleRef.current.setLatLng([lat, lng]);
      circleRef.current.setRadius(radiusMeters);
    } else {
      circleRef.current = L.circle([lat, lng], {
        radius: radiusMeters,
        color: '#000000',
        weight: 1.5,
        dashArray: '5, 5',
        fillColor: '#3b82f6',
        fillOpacity: 0.12,
      }).addTo(map);
    }

    // Zoom level tailored to radius (closer for 200m)
    const zoomLevel = radiusKm <= 0.3 ? 17 : radiusKm <= 0.6 ? 16 : 15;
    map.setView([lat, lng], zoomLevel, { animate: true });
  }, [userLocation, radiusKm]);

  // Update parking markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    locations.forEach((loc) => {
      if (loc.latitude === undefined || loc.longitude === undefined) return;

      const isSelected = selectedLocation && selectedLocation.id === loc.id;
      const marker = L.marker([loc.latitude, loc.longitude], {
        icon: createUberParkingIcon(loc, isSelected),
        zIndexOffset: isSelected ? 1000 : 100
      });

      marker.on('click', () => {
        if (onSelectLocation) {
          onSelectLocation(loc);
        }
      });

      const distMeters = loc.distance_km !== undefined ? Math.round(loc.distance_km * 1000) : null;
      const distLabel = distMeters !== null
        ? distMeters >= 1000
          ? `${loc.distance_km} km away`
          : `${distMeters}m away`
        : '';

      const popupHtml = `
        <div style="font-family: inherit; padding: 4px 2px; min-width: 170px;">
          <h4 style="margin: 0 0 4px; font-size: 13.5px; font-weight: 700; color: #0f172a;">${loc.name}</h4>
          <p style="margin: 0 0 6px; font-size: 11.5px; color: #64748b;">${loc.address}</p>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px; font-size: 11px;">
            <strong style="color: #0f172a;">₹${loc.hourly_rate}/hr</strong>
            <span style="font-weight: 700; color: ${loc.available_slots > 0 ? '#16a34a' : '#dc2626'};">
              ${loc.available_slots > 0 ? `${loc.available_slots} Slots Left` : 'Full'}
            </span>
          </div>
          ${distLabel ? `<div style="margin-top: 4px; font-size: 11px; font-weight: 600; color: #2563eb;">🚶 ${distLabel}</div>` : ''}
        </div>
      `;

      marker.bindPopup(popupHtml);
      layer.addLayer(marker);
    });
  }, [locations, selectedLocation, onSelectLocation]);

  const displayDistance = radiusKm < 1 ? `${Math.round(radiusKm * 1000)}m` : `${radiusKm} km`;

  return (
    <div className="uber-map-container">
      {/* Uber style floating top pill */}
      <div className="uber-map-overlay-header">
        <div className="uber-search-pill">
          <span className="uber-dot green"></span>
          <span className="uber-location-name">
            {userLocation?.name || 'Aizawl Location'}
          </span>
          <span className="uber-radius-chip">{displayDistance} Walk Range</span>
        </div>
        <div className="uber-spots-counter">
          <strong>{locations.length}</strong> parking spots nearby
        </div>
      </div>

      <div
        ref={mapContainerRef}
        className="uber-map-element"
        style={{ width: '100%', height: '380px', borderRadius: '16px' }}
      />
    </div>
  );
}

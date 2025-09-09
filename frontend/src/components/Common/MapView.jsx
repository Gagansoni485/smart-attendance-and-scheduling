import React, { useEffect, useRef } from 'react';
import './MapView.css';

const MapView = ({ coordinates, className = '' }) => {
  const mapRef = useRef(null);

  useEffect(() => {
    if (coordinates && coordinates.lat && coordinates.lng) {
      // Simple map placeholder - in production, you'd use Google Maps, Leaflet, etc.
      const mapContainer = mapRef.current;
      if (mapContainer) {
        mapContainer.innerHTML = `
          <div class="map-placeholder">
            <div class="map-marker">📍</div>
            <div class="map-coordinates">
              <p>Lat: ${coordinates.lat.toFixed(6)}</p>
              <p>Lng: ${coordinates.lng.toFixed(6)}</p>
            </div>
          </div>
        `;
      }
    }
  }, [coordinates]);

  if (!coordinates) {
    return (
      <div className={`map-view ${className}`}>
        <div className="map-placeholder">
          <p>No location data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`map-view ${className}`}>
      <div ref={mapRef} className="map-container">
        Loading map...
      </div>
    </div>
  );
};

export default MapView;
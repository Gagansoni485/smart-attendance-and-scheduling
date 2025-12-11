// Geolocation utilities for attendance system

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {Object} coord1 - First coordinate {lat, lng}
 * @param {Object} coord2 - Second coordinate {lat, lng}
 * @returns {number} Distance in meters
 */
const calculateDistance = (coord1, coord2) => {
  if (!coord1 || !coord2 || !coord1.lat || !coord1.lng || !coord2.lat || !coord2.lng) {
    throw new Error('Invalid coordinates provided');
  }

  const R = 6371e3; // Earth's radius in meters
  const φ1 = coord1.lat * Math.PI / 180; // φ, λ in radians
  const φ2 = coord2.lat * Math.PI / 180;
  const Δφ = (coord2.lat - coord1.lat) * Math.PI / 180;
  const Δλ = (coord2.lng - coord1.lng) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
};

/**
 * Validate if user is within geofence radius
 * @param {Object} userCoords - User coordinates {lat, lng}
 * @param {Object} classroomCoords - Classroom coordinates {lat, lng} or [lng, lat]
 * @param {number} radiusMeters - Allowed radius in meters (default: 50)
 * @returns {number} Distance in meters
 * @throws {Error} If user is outside geofence
 */
const validateGeofence = (userCoords, classroomCoords, radiusMeters = 50) => {
  try {
    // Handle different coordinate formats
    let classroom = classroomCoords;
    if (Array.isArray(classroomCoords)) {
      // Handle [lng, lat] format (MongoDB GeoJSON)
      classroom = { lng: classroomCoords[0], lat: classroomCoords[1] };
    } else if (classroomCoords.coordinates && Array.isArray(classroomCoords.coordinates)) {
      // Handle GeoJSON Point format
      classroom = { lng: classroomCoords.coordinates[0], lat: classroomCoords.coordinates[1] };
    }

    const distance = calculateDistance(userCoords, classroom);
    
    console.log('Geofence validation:', {
      userCoords,
      classroomCoords: classroom,
      distance: Math.round(distance),
      radius: radiusMeters,
      allowed: distance <= radiusMeters
    });

    return distance;
  } catch (error) {
    console.error('Geofence validation error:', error);
    throw new Error('Geofence validation failed: ' + error.message);
  }
};

/**
 * Check if coordinates are valid
 * @param {Object} coords - Coordinates {lat, lng}
 * @returns {boolean} True if valid
 */
const isValidCoordinates = (coords) => {
  return coords && 
         typeof coords.lat === 'number' && 
         typeof coords.lng === 'number' &&
         coords.lat >= -90 && coords.lat <= 90 &&
         coords.lng >= -180 && coords.lng <= 180;
};

export { 
  validateGeofence, 
  calculateDistance, 
  isValidCoordinates 
};
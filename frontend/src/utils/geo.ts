
export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  if (lat1 === undefined || lon1 === undefined || lat2 === undefined || lon2 === undefined ||
      lat1 === null || lon1 === null || lat2 === null || lon2 === null ||
      isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) {
    return 0;
  }
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return Number(d.toFixed(2)) || 0;
};

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

export const getEstimateTime = (distanceKm: number, type: 'fastest' | 'shortest' | 'avoid_traffic'): number => {
  const dist = isNaN(distanceKm) ? 0 : distanceKm;
  switch (type) {
    case 'fastest':
      return Math.round(dist * 3) || 5;
    case 'shortest':
      return Math.round(dist * 0.85 * 4.5) || 5;
    case 'avoid_traffic':
      return Math.round(dist * 1.2 * 3.8) || 5;
    default:
      return Math.round(dist * 3) || 5;
  }
};

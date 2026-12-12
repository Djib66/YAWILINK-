// Position du visiteur : demandée au navigateur, gardée le temps de la visite
export const CONAKRY = { lat: 9.5900, lng: -13.6300 };

export function positionGardee() {
  try {
    const p = JSON.parse(sessionStorage.getItem('yawilink_position') || 'null');
    return p && typeof p.lat === 'number' ? p : null;
  } catch { return null; }
}

export function garderPosition(p) {
  try { sessionStorage.setItem('yawilink_position', JSON.stringify(p)); } catch {}
}

export function demanderPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Votre téléphone ne permet pas la localisation.')); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        garderPosition(p);
        resolve(p);
      },
      (err) => reject(new Error(err.code === 1
        ? 'Localisation refusée. Autorisez-la dans les réglages du navigateur.'
        : 'Position introuvable. Réessayez à l\'extérieur ou activez le GPS.')),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  });
}

export function formaterDistance(km) {
  if (km == null) return '';
  return km < 1 ? `à ${Math.round(km * 1000)} m` : `à ${String(km).replace('.', ',')} km`;
}

// Distance en km entre deux points (même formule que la base)
export function distanceKm(a, b) {
  const r = (x) => (x * Math.PI) / 180;
  const d = 2 * 6371 * Math.asin(Math.sqrt(
    Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2
  ));
  return Math.round(d * 10) / 10;
}

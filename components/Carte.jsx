'use client';
import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import { CONAKRY } from '@/lib/position';

const COULEURS = { presta: '#0B6E4F', moi: '#1E4F8A', client: '#B45309' };

// Carte OpenStreetMap (Leaflet).
// points : [{ lat, lng, type: 'presta' | 'moi' | 'client', titre, lien }]
// onClic(lat, lng) : facultatif, pour placer un point en touchant la carte
export default function Carte({ points = [], centre, zoom = 13, hauteur = 320, onClic, ajuster = true }) {
  const boite = useRef(null);
  const carte = useRef(null);
  const couche = useRef(null);
  const L = useRef(null);
  const clic = useRef(onClic);
  clic.current = onClic;
  const pts = useRef(points);
  pts.current = points;

  function dessiner() {
    if (!carte.current) return;
    const leaflet = L.current;
    couche.current.clearLayers();
    const valides = pts.current.filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number');
    for (const p of valides) {
      const m = leaflet.circleMarker([p.lat, p.lng], {
        radius: p.type === 'presta' ? 9 : 8, color: '#fff', weight: 2,
        fillColor: COULEURS[p.type] || COULEURS.presta, fillOpacity: 1,
      }).addTo(couche.current);
      if (p.titre) {
        const el = document.createElement(p.lien ? 'a' : 'span');
        el.textContent = p.titre;
        if (p.lien) el.href = p.lien;
        m.bindPopup(el);
      }
    }
    if (ajuster && valides.length > 1) {
      carte.current.fitBounds(valides.map((p) => [p.lat, p.lng]), { padding: [30, 30], maxZoom: 16 });
    } else if (valides.length === 1) {
      carte.current.setView([valides[0].lat, valides[0].lng], Math.max(carte.current.getZoom(), 15));
    }
  }

  useEffect(() => {
    let annule = false;
    import('leaflet').then((mod) => {
      if (annule || carte.current) return;
      L.current = mod.default || mod;
      const c = centre || CONAKRY;
      const m = L.current.map(boite.current, { scrollWheelZoom: false }).setView([c.lat, c.lng], zoom);
      L.current.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '© contributeurs OpenStreetMap',
      }).addTo(m);
      couche.current = L.current.layerGroup().addTo(m);
      m.on('click', (e) => clic.current?.(e.latlng.lat, e.latlng.lng));
      carte.current = m;
      dessiner();
    });
    return () => { annule = true; carte.current?.remove(); carte.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { dessiner(); }, [JSON.stringify(points)]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={boite} style={{ height: hauteur, width: '100%', borderRadius: 16, overflow: 'hidden', border: '1px solid var(--bord)', zIndex: 0 }} />;
}

export function Legende({ elements }) {
  return (
    <div className="puces" style={{ gap: 12 }}>
      {elements.map(([type, texte]) => (
        <span key={type} className="petit" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 5, background: COULEURS[type] }} />{texte}
        </span>
      ))}
    </div>
  );
}

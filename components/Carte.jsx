'use client';
import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { CONAKRY, garderPosition } from '@/lib/position';
import { useT } from '@/lib/affichage';

const COULEURS = { presta: '#00875A', moi: '#1E4F8A', client: '#B45309' };

const echapper = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Initiales d'un nom : « Alpha Barry » → « AB »
export function initialesDe(nom) {
  return String(nom || '').split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0]).join('').toUpperCase() || '•';
}

// Direction (en degrés, 0 = nord) entre deux positions
export function cap(a, b) {
  if (!a || !b) return null;
  const r = (x) => (x * Math.PI) / 180;
  const y = Math.sin(r(b.lng - a.lng)) * Math.cos(r(b.lat));
  const x = Math.cos(r(a.lat)) * Math.sin(r(b.lat)) - Math.sin(r(a.lat)) * Math.cos(r(b.lat)) * Math.cos(r(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// Dessin d'un point : pastille (initiales + texte), flèche de direction, ou rond simple
function icone(L, p) {
  const couleur = COULEURS[p.type] || COULEURS.presta;
  if (p.type === 'moi') {
    return L.divIcon({ className: 'pt-carte', iconSize: [18, 18], html: '<span class="pt-moi"></span>' });
  }
  if (typeof p.cap === 'number') {
    return L.divIcon({
      className: 'pt-carte', iconSize: [34, 34],
      html: `<span class="pt-fleche" style="--c:${couleur}"><svg viewBox="0 0 24 24" style="transform:rotate(${Math.round(p.cap)}deg)"><path d="M12 3l6 16-6-3.5L6 19z" fill="#fff"/></svg></span>`,
    });
  }
  if (p.etiquette || p.initiales) {
    const ini = echapper(p.initiales || initialesDe(p.titre));
    const photo = p.photo ? `<img src="${echapper(p.photo)}" alt="">` : ini;
    return L.divIcon({
      className: 'pt-carte', iconSize: null, iconAnchor: [16, 16],
      html: `<span class="pt-pastille${p.choisi ? ' choisi' : ''}" style="--c:${couleur}"><i class="${p.enLigne ? 'en-ligne' : ''}">${photo}</i>${p.etiquette ? `<b>${echapper(p.etiquette)}</b>` : ''}</span>`,
    });
  }
  return null;
}

// Carte OpenStreetMap (Leaflet), gratuite.
// points : [{ lat, lng, type: 'presta' | 'moi' | 'client', titre, lien,
//             etiquette, initiales, photo, enLigne, cap, choisi, id }]
// onClic(lat, lng) : placer un point en touchant la carte
// onChoisir(point) : un point a été touché (fiche en bas de la carte)
// trajet : [{lat,lng},{lat,lng}] trace une ligne en pointillé entre deux personnes
// outils : boutons « ma position » et « plein écran » ; regrouper : profils proches regroupés
export default function Carte({
  points = [], centre, zoom = 13, hauteur = 320, onClic, ajuster = true,
  onChoisir, trajet, outils = false, regrouper = false, enfants,
}) {
  const t = useT();
  const cadre = useRef(null);
  const boite = useRef(null);
  const carte = useRef(null);
  const couche = useRef(null);
  const L = useRef(null);
  const clic = useRef(onClic);
  clic.current = onClic;
  const choisir = useRef(onChoisir);
  choisir.current = onChoisir;
  const pts = useRef(points);
  pts.current = points;
  const ligne = useRef(trajet);
  ligne.current = trajet;
  const dejaCadre = useRef(false);
  const [moi, setMoi] = useState(null);
  const moiRef = useRef(null);
  moiRef.current = moi;
  const [plein, setPlein] = useState(false);
  const [message, setMessage] = useState('');

  function dessiner(recadrer) {
    if (!carte.current) return;
    const leaflet = L.current;
    couche.current.clearLayers();
    let valides = pts.current.filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number');
    if (moiRef.current) valides = [...valides, { ...moiRef.current, type: 'moi', titre: t('Vous êtes ici') }];

    // Regroupement simple : les points à moins de 44 px l'un de l'autre forment un groupe
    let groupes = valides.map((p) => [p]);
    if (regrouper && valides.length > 6) {
      groupes = [];
      for (const p of valides) {
        const xy = carte.current.latLngToLayerPoint([p.lat, p.lng]);
        const g = p.type === 'presta' && !p.choisi && groupes.find((x) => x[0].type === 'presta' && !x[0].choisi && x.xy.distanceTo(xy) < 44);
        if (g) g.push(p); else { const n = [p]; n.xy = xy; groupes.push(n); }
      }
    }

    for (const g of groupes) {
      if (g.length > 1) {
        const lat = g.reduce((s, p) => s + p.lat, 0) / g.length;
        const lng = g.reduce((s, p) => s + p.lng, 0) / g.length;
        const m = leaflet.marker([lat, lng], {
          icon: leaflet.divIcon({ className: 'pt-carte', iconSize: [38, 38], html: `<span class="pt-groupe">${g.length}</span>` }),
        }).addTo(couche.current);
        m.on('click', () => carte.current.setView([lat, lng], Math.min(carte.current.getZoom() + 2, 18)));
        continue;
      }
      const p = g[0];
      const ic = icone(leaflet, p);
      const m = ic
        ? leaflet.marker([p.lat, p.lng], { icon: ic, zIndexOffset: p.choisi ? 1000 : p.type === 'moi' ? 500 : 0 }).addTo(couche.current)
        : leaflet.circleMarker([p.lat, p.lng], {
          radius: p.type === 'presta' ? 9 : 8, color: '#fff', weight: 2,
          fillColor: COULEURS[p.type] || COULEURS.presta, fillOpacity: 1,
        }).addTo(couche.current);
      if (choisir.current && p.type !== 'moi') {
        m.on('click', () => choisir.current(p));
      } else if (p.titre) {
        const el = document.createElement(p.lien ? 'a' : 'span');
        el.textContent = p.titre;
        if (p.lien) el.href = p.lien;
        m.bindPopup(el);
      }
    }

    const tr = (ligne.current || []).filter((p) => p && typeof p.lat === 'number');
    if (tr.length === 2) {
      leaflet.polyline(tr.map((p) => [p.lat, p.lng]), { color: COULEURS.presta, weight: 4, opacity: 0.8, dashArray: '2 9', lineCap: 'round' }).addTo(couche.current);
    }

    if (!recadrer) return;
    const tous = [...valides.map((p) => [p.lat, p.lng])];
    if (ajuster && tous.length > 1) {
      carte.current.fitBounds(tous, { padding: [40, 40], maxZoom: 16 });
    } else if (tous.length === 1) {
      carte.current.setView(tous[0], Math.max(carte.current.getZoom(), 15));
    }
  }

  useEffect(() => {
    let annule = false;
    import('leaflet').then((mod) => {
      if (annule || carte.current) return;
      L.current = mod.default || mod;
      const c = centre || CONAKRY;
      const m = L.current.map(boite.current, { scrollWheelZoom: false, zoomControl: !outils }).setView([c.lat, c.lng], zoom);
      L.current.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '© OpenStreetMap',
      }).addTo(m);
      couche.current = L.current.layerGroup().addTo(m);
      m.on('click', (e) => clic.current?.(e.latlng.lat, e.latlng.lng));
      if (regrouper) m.on('zoomend', () => dessiner(false));
      carte.current = m;
      dessiner(true);
      dejaCadre.current = true;
      // La taille du cadre change (onglet ouvert, rotation, plein écran) : la carte se recalcule
      if (typeof ResizeObserver !== 'undefined') {
        let taille = '';
        const obs = new ResizeObserver(([e]) => {
          const t2 = `${Math.round(e.contentRect.width)}x${Math.round(e.contentRect.height)}`;
          if (t2 === taille) return;
          const premiere = !taille || taille.startsWith('0x') || taille.endsWith('x0');
          taille = t2;
          m.invalidateSize();
          if (premiere) dessiner(true);
        });
        obs.observe(boite.current);
        m.on('unload', () => obs.disconnect());
      }
    });
    return () => { annule = true; carte.current?.remove(); carte.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Nouveaux points : on redessine ; on recadre seulement si l'ensemble a changé (pas à chaque mouvement)
  const signature = points.filter((p) => typeof p.lat === 'number').map((p) => p.id || p.titre || p.type).join('|');
  const derniereSignature = useRef(signature);
  useEffect(() => {
    const recadrer = derniereSignature.current !== signature;
    derniereSignature.current = signature;
    dessiner(recadrer);
  }, [JSON.stringify(points), JSON.stringify(trajet), moi]); // eslint-disable-line react-hooks/exhaustive-deps

  // Plein écran : la carte recalcule sa taille
  useEffect(() => {
    const id = setTimeout(() => carte.current?.invalidateSize(), 60);
    document.body.style.overflow = plein ? 'hidden' : '';
    return () => { clearTimeout(id); document.body.style.overflow = ''; };
  }, [plein]);

  function maPosition() {
    setMessage('');
    if (!navigator.geolocation) { setMessage(t('Votre téléphone ne permet pas la localisation.')); return; }
    navigator.geolocation.getCurrentPosition((x) => {
      const p = { lat: x.coords.latitude, lng: x.coords.longitude };
      garderPosition(p);
      setMoi(p);
      carte.current?.setView([p.lat, p.lng], Math.max(carte.current.getZoom(), 15));
    }, (e) => setMessage(t(e.code === 1 ? 'Localisation refusée. Autorisez-la dans les réglages du navigateur.' : 'Position introuvable. Réessayez à l\'extérieur ou activez le GPS.')),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }

  const zoomer = (d) => carte.current?.setZoom(carte.current.getZoom() + d);

  return (
    <div ref={cadre} className={`carte-cadre${plein ? ' plein' : ''}`} style={plein ? undefined : { height: hauteur }}>
      <div ref={boite} className="carte-fond" />
      {outils && (
        <div className="carte-outils">
          <button type="button" onClick={maPosition} aria-label={t('Ma position')} title={t('Ma position')}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="7" /></svg>
          </button>
          <button type="button" onClick={() => setPlein((x) => !x)} aria-label={t(plein ? 'Fermer le plein écran' : 'Plein écran')} title={t(plein ? 'Fermer le plein écran' : 'Plein écran')}>
            {plein
              ? <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></svg>
              : <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>}
          </button>
          <button type="button" onClick={() => zoomer(1)} aria-label={t('Zoomer')}>+</button>
          <button type="button" onClick={() => zoomer(-1)} aria-label={t('Dézoomer')}>−</button>
        </div>
      )}
      {message && <div className="carte-message" role="status">{message}</div>}
      {enfants}
    </div>
  );
}

export function Legende({ elements }) {
  const t = useT();
  return (
    <div className="puces" style={{ gap: 12 }}>
      {elements.map(([type, texte]) => (
        <span key={type} className="petit" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 5, background: COULEURS[type] }} />{t(texte)}
        </span>
      ))}
    </div>
  );
}

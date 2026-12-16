import { SUIVI, rangEtape, etapeVue } from '@/lib/mission';
import { Check } from 'lucide-react';

const heureDe = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

// Les étapes d'une mission, vues par le client, le prestataire ou le back-office (role).
// compact : une ligne de points (tableau du back-office)
export default function SuiviEtapes({ mission, evenements = [], role, compact = false }) {
  const etape = etapeVue(mission.etape, role);
  const rang = rangEtape(etape);
  const heure = (etapes) => {
    const e = [...evenements].reverse().find((x) => etapes.includes(x.etape));
    return e ? heureDe(e.created_at) : '';
  };
  const lignes = SUIVI.map((s, i) => {
    const atteint = rangEtape(s.etapes[0]) <= rang;
    const suivant = SUIVI[i + 1];
    const actuel = atteint && (!suivant || rangEtape(suivant.etapes[0]) > rang) && etape !== 'facturee';
    return { ...s, atteint, actuel, fait: atteint && !actuel };
  });

  if (compact) {
    return (
      <ol className="points-etapes" aria-label="Étapes">
        {lignes.map((s) => (
          <li key={s.id} className={s.actuel ? 'actuel' : s.fait ? 'fait' : ''} title={`${s.admin}${s.atteint ? ` · ${heure(s.etapes)}` : ''}`} />
        ))}
      </ol>
    );
  }

  // Sous-ligne de l'arrivée : confirmée ou non par le client
  const arrivee = mission.arrivee_le && (mission.arrivee_confirmee_le
    ? `Confirmé par le client à ${heureDe(mission.arrivee_confirmee_le)}`
    : 'En attente de la confirmation du client');

  return (
    <ol className="suivi">
      {lignes.map((s) => (
        <li key={s.id} className={s.actuel ? 'actuel' : s.fait ? 'fait' : ''}>
          <span className="suivi-point">{s.fait ? <Check strokeWidth={3} /> : ''}</span>
          <span className="suivi-nom">
            {s[role]}
            {s.id === 'arrive' && s.atteint && arrivee && role !== 'client' && (
              <span className={`suivi-sous ${mission.arrivee_confirmee_le ? 'ok' : ''}`}>{arrivee}</span>
            )}
            {s.id === 'devis' && s.atteint && role !== 'client' && etape === 'devis_a_valider' && (
              <span className="suivi-sous">{role === 'admin' ? 'À valider : ajoutez les frais Yawilink' : 'Chez Yawilink pour validation'}</span>
            )}
          </span>
          {s.atteint && <span className="petit">{heure(s.etapes)}</span>}
        </li>
      ))}
    </ol>
  );
}

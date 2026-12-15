'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

// « Papillon » : petite bulle animée qui arrive en volant en bas de l'écran.
// - message seul : disparaît toute seule après quelques secondes
// - avec actions : reste jusqu'à ce qu'on réponde (ex. « Oui, il est arrivé »)
export default function Papillon({ message, sous, actions, onFermer, duree = 5000, ton = 'vert' }) {
  useEffect(() => {
    if (actions?.length || !onFermer) return undefined;
    const t = setTimeout(onFermer, duree);
    return () => clearTimeout(t);
  }, [actions, onFermer, duree]);

  return (
    <div className={`papillon papillon-${ton} ${actions?.length ? 'papillon-question' : ''}`} role={actions?.length ? 'alertdialog' : 'status'} aria-live="polite">
      <div className="papillon-texte">
        <b>{message}</b>
        {sous && <span>{sous}</span>}
      </div>
      {actions?.length > 0 && (
        <div className="papillon-actions">
          {actions.map((a) => (
            <button key={a.label} className={`btn btn-petit ${a.classe || 'btn-blanc'}`} onClick={a.onClick} disabled={a.disabled}>{a.label}</button>
          ))}
        </div>
      )}
      {onFermer && <button className="papillon-x" onClick={onFermer} aria-label="Fermer">×</button>}
    </div>
  );
}

// Pile de bulles passagères (back-office : un événement = une bulle)
export function usePapillons() {
  const [liste, setListe] = useState([]);
  const n = useRef(0);
  const ajouter = useCallback((message, sous, ton) => {
    n.current += 1;
    const id = n.current;
    setListe((l) => [...l.slice(-3), { id, message, sous, ton }]);
  }, []);
  const retirer = useCallback((id) => setListe((l) => l.filter((x) => x.id !== id)), []);
  const rendu = (
    <div className="papillons">
      {liste.map((p) => <Papillon key={p.id} message={p.message} sous={p.sous} ton={p.ton} onFermer={() => retirer(p.id)} duree={7000} />)}
    </div>
  );
  return [rendu, ajouter];
}

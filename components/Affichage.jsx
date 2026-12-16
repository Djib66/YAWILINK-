'use client';
import { Moon, Sun } from 'lucide-react';
import { changerLangue, changerTheme, useLangue, useTheme } from '@/lib/affichage';

// Deux petits boutons : FR / EN et clair / sombre
export default function BoutonsAffichage({ sombre = false }) {
  const theme = useTheme();
  const langue = useLangue();
  const enSombre = theme === 'sombre';
  return (
    <div className={`affichage ${sombre ? 'sur-sombre' : ''}`}>
      <button type="button" className="affichage-btn affichage-langue" onClick={() => changerLangue(langue === 'en' ? 'fr' : 'en')}
        aria-label={langue === 'en' ? 'Passer en français' : 'Switch to English'} title={langue === 'en' ? 'Français' : 'English'}>
        {langue === 'en' ? 'EN' : 'FR'}
      </button>
      <button type="button" className="affichage-btn" onClick={() => changerTheme(enSombre ? 'clair' : 'sombre')}
        aria-label={enSombre ? (langue === 'en' ? 'Light mode' : 'Mode clair') : (langue === 'en' ? 'Dark mode' : 'Mode sombre')}>
        {enSombre ? <Sun size={17} /> : <Moon size={17} />}
      </button>
    </div>
  );
}

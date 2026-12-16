import { LANGUES, TEXTES, avancement } from '@/lib/traductions';
import { lireLangue } from '@/lib/langueServeur';
import BoutonsApercu from './BoutonsApercu';

export const metadata = {
  title: 'Traductions — Yawilink',
  robots: { index: false, follow: false },
};

// Page de travail (pas dans les menus) : avancement des traductions et aperçu du site dans chaque langue
export default async function Langues() {
  const langue = await lireLangue();
  const nationales = LANGUES.filter((l) => l.code !== 'fr');

  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">Page de travail</span>
          <h1>Traductions du site</h1>
          <p>
            Les phrases se remplissent dans le fichier <code>lib/traductions.js</code>. Une phrase pas encore traduite
            s'affiche en français. Quand une langue est relue, on met <code>valide: true</code> : elle apparaît alors en haut du site.
          </p>
        </div>
      </section>

      <section className="s-conteneur s-legal s-legal-large">
        <div className="s-langues-cartes">
          {nationales.map((l) => (
            <div key={l.code} className="s-langue-carte">
              <b>{l.nom}</b>
              <div className="s-langue-barre"><span style={{ width: `${avancement(l.code)}%` }} /></div>
              <small>{avancement(l.code)} % traduit · {l.valide ? 'validée, visible sur le site' : 'pas encore visible sur le site'}</small>
            </div>
          ))}
        </div>

        <BoutonsApercu langue={langue} />

        <div className="s-langues-tableau">
          <table>
            <thead>
              <tr><th>Français</th>{nationales.map((l) => <th key={l.code}>{l.nom}</th>)}</tr>
            </thead>
            <tbody>
              {Object.entries(TEXTES).map(([cle, t]) => (
                <tr key={cle}>
                  <td>{t.fr}</td>
                  {nationales.map((l) => <td key={l.code}>{t[l.code] || <span className="s-a-remplir">à traduire</span>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

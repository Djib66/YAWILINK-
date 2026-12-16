'use client';
import Link from 'next/link';
import { SOCIETE, REGLES, DONNEES } from '@/lib/societe';
import { useLangue } from '@/lib/affichage';

const SOURCES = { SOCIETE, REGLES, DONNEES };
const valeurDe = (cle) => { const [src, champ] = cle.split('.'); return SOURCES[src]?.[champ] || ''; };

// Remplace {{SOCIETE.email|aide fr|aide en}} par la valeur, ou une case jaune « à compléter »
function Texte({ texte, en }) {
  const morceaux = String(texte).split(/(\{\{[^}]+\}\})/g);
  return morceaux.map((m, i) => {
    const x = m.match(/^\{\{([^|]+)\|([^|]*)\|([^}]*)\}\}$/);
    if (!x) return m;
    const v = valeurDe(x[1]);
    return v ? <b key={i}>{v}</b> : <span key={i} className="s-a-remplir" title="À compléter dans lib/societe.js">{en ? x[3] : x[2]}</span>;
  });
}

const MOTS = {
  sommaire: ['Sommaire', 'Contents'], maj: ['Dernière mise à jour', 'Last updated'], date: ['date à compléter', 'date to be completed'],
  surtitre: ['Informations légales', 'Legal information'],
  note: ['Les cases jaunes seront remplies avec les informations officielles de Yawilink.', 'Yellow boxes will be filled in with Yawilink\'s official information.'],
  element: ['Élément', 'Item'], role: ['Rôle', 'Purpose'], duree: ['Durée', 'Duration'], autres: ['Autres textes', 'Other documents'],
};

export default function TexteLegal({ page, autres = [] }) {
  const en = useLangue() === 'en';
  const l = (o) => (en ? o.en : o.fr);
  const mot = (k) => MOTS[k][en ? 1 : 0];
  const tout = JSON.stringify(page);
  const aRemplir = (tout.match(/\{\{([^|]+)\|/g) || []).some((m) => !valeurDe(m.slice(2, -1))) || (page.fiche || []).some((f) => !valeurDe(f.cle));
  const maj = valeurDe(page.maj);

  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">{mot('surtitre')}</span>
          <h1>{l(page.titre)}</h1>
          <p>{l(page.intro)}</p>
        </div>
      </section>

      <section className="s-conteneur s-legal">
        {aRemplir && <p className="s-legal-note">{mot('note')}</p>}

        {page.sections.length > 3 && (
          <nav className="s-legal-sommaire" aria-label={mot('sommaire')}>
            <b>{mot('sommaire')}</b>
            <ol>{page.sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{l(s.titre)}</a></li>)}</ol>
          </nav>
        )}

        {page.fiche && (
          <dl className="s-legal-fiche">
            {page.fiche.map((f) => (
              <div key={f.cle}>
                <dt>{l(f)}</dt>
                <dd>{valeurDe(f.cle) || <span className="s-a-remplir">{f.aide[en ? 1 : 0]}</span>}</dd>
              </div>
            ))}
          </dl>
        )}

        {page.tableau && (
          <div className="s-legal-tableau">
            <table>
              <thead><tr><th>{mot('element')}</th><th>{mot('role')}</th><th>{mot('duree')}</th></tr></thead>
              <tbody>{page.tableau.map((r) => <tr key={r.nom}><td><code>{r.nom}</code></td><td>{l(r)}</td><td>{l(r.duree)}</td></tr>)}</tbody>
            </table>
          </div>
        )}

        {page.sections.map((s, n) => (
          <div key={s.id}>
            <h2 id={s.id}>{page.sections.length > 3 ? `${n + 1}. ` : ''}{l(s.titre)}</h2>
            {s.blocs.map((b, i) => {
              if (b.type === 'p') return <p key={i}><Texte texte={l(b)} en={en} /></p>;
              if (b.type === 'sous') return <h3 key={i}>{l(b)}</h3>;
              return <ul key={i} className="s-legal-liste">{b.items.map((it, j) => <li key={j}><Texte texte={l(it)} en={en} /></li>)}</ul>;
            })}
          </div>
        ))}

        <p className="s-legal-maj">{mot('maj')} : {maj || <span className="s-a-remplir">{mot('date')}</span>}</p>

        {autres.length > 0 && (
          <nav className="s-legal-autres" aria-label={mot('autres')}>
            <b>{mot('autres')}</b>
            {autres.map((a) => <Link key={a.slug} href={`/${a.slug}`}>{l(a)}</Link>)}
          </nav>
        )}
      </section>
    </>
  );
}

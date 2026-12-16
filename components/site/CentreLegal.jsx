'use client';
import Link from 'next/link';
import { PAGES_LEGALES, ESSENTIEL } from '@/lib/legal';
import { useLangue } from '@/lib/affichage';

export default function CentreLegal() {
  const en = useLangue() === 'en';
  const l = (o) => (en ? o.en : o.fr);
  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">{en ? 'Legal information' : 'Informations légales'}</span>
          <h1>{en ? 'Our rules, clearly explained' : 'Nos règles, expliquées clairement'}</h1>
          <p>{en ? 'Every document in one place, each with a short summary.' : 'Tous les textes au même endroit, chacun avec un court résumé.'}</p>
        </div>
      </section>
      <section className="s-conteneur s-legal">
        <div className="s-legal-essentiel"><b>{en ? 'In short' : "L'essentiel"}</b>{l(ESSENTIEL)}</div>
        <div className="s-legal-cartes">
          {PAGES_LEGALES.map((pg) => (
            <Link key={pg.slug} href={`/${pg.slug}`} className="s-legal-carte">
              <b>{l(pg)}</b>
              <span>{l(pg.resume)}</span>
            </Link>
          ))}
        </div>
        <p className="s-legal-maj">{en ? 'These documents are a working version, to be reviewed by a Guinean lawyer before launch.' : 'Ces textes sont une version de travail, à faire relire par un juriste guinéen avant le lancement.'}</p>
      </section>
    </>
  );
}

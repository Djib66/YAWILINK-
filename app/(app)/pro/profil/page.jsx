'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, Plus, Trash2, Camera, Pencil, Building2, UserRound, Check, ImagePlus, X } from 'lucide-react';
import { supabase, initiales } from '@/lib/supabase';
import { UNITES, prixService, envoyerPhotoPublique, presence } from '@/lib/marketplace';
import Retour from '@/components/Retour';
import IconeMetier from '@/components/IconeMetier';
import { BadgesVerification, Presence } from '@/components/Badges';

const VIDE_SERVICE = { titre: '', description: '', prix: '', unite: 'a_partir', duree: '' };

export default function MonProfil() {
  const router = useRouter();
  const [uid, setUid] = useState(null);
  const [p, setP] = useState(null);
  const [form, setForm] = useState(null);
  const [services, setServices] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [service, setService] = useState(null);       // service en cours d'édition
  const [realisation, setRealisation] = useState(null); // réalisation en cours d'ajout
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [aJour, setAJour] = useState(true);            // base mise à jour (0009) ?
  const champPhoto = useRef(null);

  async function charger(u) {
    const { data, error } = await supabase.from('prestataires')
      .select('*, metiers(nom, slug)').eq('user_id', u).maybeSingle();
    if (error) { setErreur(error.message); return; }
    if (!data) { router.replace('/pro/inscription'); return; }
    setAJour('bio' in data);
    setP(data);
    setForm({
      bio: data.bio || '', type_compte: data.type_compte || 'particulier', entreprise_nom: data.entreprise_nom || '',
      rccm: data.rccm || '', nif: data.nif || '', annees_experience: data.annees_experience ?? '', horaires: data.horaires || '',
      intervient_urgence: !!data.intervient_urgence, disponible: data.disponible !== false,
    });
    const [s, ph] = await Promise.all([
      supabase.from('services_prestataire').select('*').eq('prestataire_id', data.id).order('position'),
      supabase.from('photos_travaux').select('*').eq('prestataire_id', data.id).order('created_at', { ascending: false }),
    ]);
    setServices(s.data || []);
    setPhotos(ph.data || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (!u || u.is_anonymous) { router.replace('/pro/connexion?mode=connexion'); return; }
      setUid(u.id);
      charger(u.id);
    });
  }, [router]); // eslint-disable-line react-hooks/exhaustive-deps

  const champ = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const flash = (t) => { setMessage(t); setTimeout(() => setMessage(''), 2500); };

  async function enregistrerProfil() {
    setErreur(''); setEnvoi(true);
    const maj = {
      bio: form.bio.trim() || null, type_compte: form.type_compte,
      entreprise_nom: form.type_compte === 'entreprise' ? form.entreprise_nom.trim() || null : null,
      rccm: form.type_compte === 'entreprise' ? form.rccm.trim() || null : null,
      nif: form.type_compte === 'entreprise' ? form.nif.trim() || null : null,
      annees_experience: form.annees_experience === '' ? null : Number(form.annees_experience),
      horaires: form.horaires.trim() || null, intervient_urgence: form.intervient_urgence, disponible: form.disponible,
    };
    const { error } = await supabase.from('prestataires').update(maj).eq('id', p.id);
    setEnvoi(false);
    if (error) { setErreur(error.message); return; }
    setP({ ...p, ...maj }); flash('Profil enregistré.');
  }

  async function changerPhotoProfil(e) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    try {
      setEnvoi(true);
      const url = await envoyerPhotoPublique(uid, f);
      const { error } = await supabase.from('prestataires').update({ photo_url: url }).eq('id', p.id);
      if (error) throw error;
      setP({ ...p, photo_url: url }); flash('Photo mise à jour.');
    } catch (x) { setErreur(x.message); } finally { setEnvoi(false); }
  }

  async function basculerDispo(v) {
    setForm((f) => ({ ...f, disponible: v }));
    const { error } = await supabase.from('prestataires').update({ disponible: v }).eq('id', p.id);
    if (error) setErreur(error.message); else flash(v ? 'Vous êtes disponible : les clients peuvent vous écrire.' : 'Vous êtes indisponible : vous ne recevez plus de demandes directes.');
  }

  async function enregistrerService() {
    setErreur('');
    const s = service;
    if (s.titre.trim().length < 2) { setErreur('Donnez un nom au service.'); return; }
    const ligne = {
      prestataire_id: p.id, titre: s.titre.trim(), description: s.description.trim() || null,
      prix: s.unite === 'devis' || s.prix === '' ? null : Math.round(Number(String(s.prix).replace(/\s/g, ''))),
      unite: s.unite, duree: s.duree.trim() || null, position: s.position ?? services.length,
    };
    const r = s.id
      ? await supabase.from('services_prestataire').update(ligne).eq('id', s.id).select().single()
      : await supabase.from('services_prestataire').insert(ligne).select().single();
    if (r.error) { setErreur(r.error.message); return; }
    setServices((ls) => (s.id ? ls.map((x) => (x.id === s.id ? r.data : x)) : [...ls, r.data]));
    setService(null); flash('Service enregistré.');
  }

  async function supprimerService(s) {
    if (!confirm(`Supprimer « ${s.titre} » ?`)) return;
    const { error } = await supabase.from('services_prestataire').delete().eq('id', s.id);
    if (error) { setErreur(error.message); return; }
    setServices((ls) => ls.filter((x) => x.id !== s.id));
  }

  async function enregistrerRealisation() {
    const r = realisation;
    if (!r.apres) { setErreur('Ajoutez au moins la photo du travail terminé.'); return; }
    setErreur(''); setEnvoi(true);
    try {
      const url = await envoyerPhotoPublique(uid, r.apres);
      const avant = r.avant ? await envoyerPhotoPublique(uid, r.avant) : null;
      const ligne = { prestataire_id: p.id, url };
      if (aJour) Object.assign(ligne, { titre: r.titre.trim() || null, description: r.description.trim() || null, avant_url: avant });
      const { data, error } = await supabase.from('photos_travaux').insert(ligne).select().single();
      if (error) throw error;
      setPhotos((ps) => [data, ...ps]); setRealisation(null); flash('Réalisation ajoutée.');
    } catch (x) { setErreur(x.message); } finally { setEnvoi(false); }
  }

  async function supprimerPhoto(ph) {
    if (!confirm('Retirer cette réalisation de votre profil ?')) return;
    const { error } = await supabase.from('photos_travaux').delete().eq('id', ph.id);
    if (error) { setErreur(error.message); return; }
    setPhotos((ps) => ps.filter((x) => x.id !== ph.id));
  }

  if (!p || !form) return <p className="vide">{erreur || 'Chargement…'}</p>;
  const pres = presence(p.derniere_activite);
  const complet = [p.photo_url, form.bio, services.length, photos.length >= 3, form.annees_experience !== ''].filter(Boolean).length;

  return (
    <>
      <div className="entete-page">
        <Retour href="/pro" />
        <div className="pile" style={{ gap: 2, flex: 1 }}>
          <h1>Mon profil public</h1>
          <span className="sous">C'est ce que voient les clients sur la marketplace.</span>
        </div>
      </div>

      {!aJour && <div className="alerte-demo">Une partie du profil (présentation, services, entreprise) s'activera dès que la base sera mise à jour avec <code>supabase/A-EXECUTER-UNE-FOIS.sql</code>.</div>}
      {message && <div className="info titre-icone"><Check size={17} /> {message}</div>}
      {erreur && <div className="erreur">{erreur}</div>}

      {/* Carte d'identité + complétude */}
      <section className="carte">
        <div className="ligne" style={{ gap: 14 }}>
          <button type="button" onClick={() => champPhoto.current?.click()} style={{ position: 'relative', border: 'none', background: 'none', padding: 0, cursor: 'pointer' }} aria-label="Changer la photo de profil">
            {p.photo_url ? <img src={p.photo_url} alt="" className="avatar" style={{ width: 76, height: 76, borderRadius: 20 }} /> : <div className="avatar" style={{ width: 76, height: 76, borderRadius: 20 }}>{initiales(p.nom)}</div>}
            <span style={{ position: 'absolute', right: -4, bottom: -4, width: 30, height: 30, borderRadius: '50%', background: 'var(--vert)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid #fff' }}><Camera size={14} /></span>
          </button>
          <input ref={champPhoto} type="file" accept="image/*" hidden onChange={changerPhotoProfil} />
          <div className="pile" style={{ gap: 5, minWidth: 0 }}>
            <b style={{ fontSize: 18 }}>{p.nom}</b>
            <span className="petit titre-icone" style={{ color: '#2E3340' }}><IconeMetier slug={p.metiers?.slug} nu taille={26} /> {p.metiers?.nom}</span>
            {aJour && <Presence derniere={p.derniere_activite} disponible={form.disponible} info={pres} />}
          </div>
        </div>
        {aJour && <BadgesVerification p={p} />}
        <div className="pile" style={{ gap: 6 }}>
          <span className="entete petit"><span>Profil complété</span><b>{complet * 20} %</b></span>
          <div style={{ height: 8, borderRadius: 4, background: 'var(--bord)', overflow: 'hidden' }}><div style={{ width: `${complet * 20}%`, height: '100%', background: 'var(--vert)', transition: 'width .3s' }} /></div>
          {complet < 5 && <span className="petit" style={{ fontSize: 12.5 }}>Photo, présentation, au moins un service, 3 réalisations et vos années d'expérience : un profil complet reçoit beaucoup plus de demandes.</span>}
        </div>
        <Link href={`/p/${p.id}`} className="btn btn-blanc btn-petit"><Eye size={18} /> Voir mon profil comme un client</Link>
      </section>

      {aJour && (
        <label className="interrupteur carte" style={{ flexDirection: 'row', padding: '14px 18px' }}>
          <span className="pile" style={{ gap: 2 }}>
            <span>Disponible pour de nouvelles demandes</span>
            <span className="petit" style={{ fontWeight: 400 }}>Coupez quand vous êtes occupé ou en congé.</span>
          </span>
          <input type="checkbox" checked={form.disponible} onChange={(e) => basculerDispo(e.target.checked)} />
        </label>
      )}

      {/* Présentation */}
      {aJour && (
        <section className="carte" style={{ gap: 14 }}>
          <h2>Présentation</h2>
          <div className="grille2">
            <button type="button" className={`puce ${form.type_compte === 'particulier' ? 'on' : ''}`} style={{ minHeight: 48, borderRadius: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={() => setForm((f) => ({ ...f, type_compte: 'particulier' }))}><UserRound size={16} /> Artisan indépendant</button>
            <button type="button" className={`puce ${form.type_compte === 'entreprise' ? 'on' : ''}`} style={{ minHeight: 48, borderRadius: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={() => setForm((f) => ({ ...f, type_compte: 'entreprise' }))}><Building2 size={16} /> Entreprise</button>
          </div>
          {form.type_compte === 'entreprise' && (
            <div className="pile">
              <div className="champ"><label htmlFor="ent">Nom de l'entreprise</label><input id="ent" value={form.entreprise_nom} onChange={champ('entreprise_nom')} placeholder="Ex. : Diallo Plomberie SARLU" /></div>
              <div className="grille2">
                <div className="champ"><label htmlFor="rccm">RCCM</label><input id="rccm" value={form.rccm} onChange={champ('rccm')} placeholder="GN.TCC.…" /></div>
                <div className="champ"><label htmlFor="nif">NIF</label><input id="nif" value={form.nif} onChange={champ('nif')} /></div>
              </div>
              <span className="petit">Yawilink vérifie ces numéros avant d'afficher le badge « Entreprise vérifiée ». Les changer retire le badge jusqu'à la nouvelle vérification.</span>
            </div>
          )}
          <div className="champ">
            <label htmlFor="bio">Qui êtes-vous, que faites-vous de mieux ?</label>
            <textarea id="bio" rows={5} maxLength={1200} value={form.bio} onChange={champ('bio')} placeholder="Ex. : Plombier depuis 12 ans à Ratoma. Je répare les fuites, installe les chauffe-eau et refais les salles de bain. Travail propre, devis clair." />
            <span className="petit" style={{ textAlign: 'right' }}>{form.bio.length} / 1200</span>
          </div>
          <div className="grille2">
            <div className="champ"><label htmlFor="exp">Années d'expérience</label><input id="exp" type="number" inputMode="numeric" min={0} max={70} value={form.annees_experience} onChange={champ('annees_experience')} /></div>
            <div className="champ"><label htmlFor="hor">Horaires</label><input id="hor" value={form.horaires} onChange={champ('horaires')} placeholder="Lun–Sam, 8h–19h" /></div>
          </div>
          <label className="interrupteur"><span>J'accepte les urgences (soir, week-end)</span><input type="checkbox" checked={form.intervient_urgence} onChange={champ('intervient_urgence')} /></label>
          <button className="btn btn-vert" disabled={envoi} onClick={enregistrerProfil}>{envoi ? 'Enregistrement…' : 'Enregistrer la présentation'}</button>
        </section>
      )}

      {/* Services */}
      {aJour && (
        <section className="carte">
          <div className="section-titre-app"><h2>Mes services et prix</h2><span className="petit">{services.length}</span></div>
          {services.length === 0 && !service && <p className="petit">Ajoutez ce que vous faites, avec un prix indicatif. Exemple : « Réparer une fuite · à partir de 100 000 GNF ».</p>}
          {services.map((s) => (
            <div key={s.id} className="service-ligne">
              <span className="pile" style={{ gap: 3 }}><b>{s.titre}</b>{s.description && <span className="petit">{s.description}</span>}<span className="service-prix" style={{ textAlign: 'left' }}>{prixService(s)}{s.duree ? ` · ${s.duree}` : ''}</span></span>
              <span className="ligne" style={{ gap: 6, alignSelf: 'flex-start' }}>
                <button className="retour" style={{ width: 38, height: 38 }} onClick={() => setService({ ...VIDE_SERVICE, ...s, prix: s.prix ?? '', description: s.description || '', duree: s.duree || '' })} aria-label="Modifier"><Pencil size={16} /></button>
                <button className="retour" style={{ width: 38, height: 38, color: 'var(--rouge)' }} onClick={() => supprimerService(s)} aria-label="Supprimer"><Trash2 size={16} /></button>
              </span>
            </div>
          ))}
          {service ? (
            <div className="ligne-devis" style={{ gap: 10 }}>
              <div className="champ"><label htmlFor="st">Nom du service</label><input id="st" value={service.titre} onChange={(e) => setService({ ...service, titre: e.target.value })} placeholder="Ex. : Installer un chauffe-eau" maxLength={80} /></div>
              <div className="champ"><label htmlFor="sd">Détail (facultatif)</label><textarea id="sd" rows={2} value={service.description} onChange={(e) => setService({ ...service, description: e.target.value })} maxLength={500} /></div>
              <div className="grille2">
                <div className="champ"><label htmlFor="su">Prix</label>
                  <select id="su" value={service.unite} onChange={(e) => setService({ ...service, unite: e.target.value })}>
                    {Object.entries(UNITES).map(([k, v]) => <option key={k} value={k}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>)}
                  </select>
                </div>
                <div className="champ"><label htmlFor="sp">Montant (GNF)</label><input id="sp" inputMode="numeric" disabled={service.unite === 'devis'} value={service.prix} onChange={(e) => setService({ ...service, prix: e.target.value.replace(/[^\d]/g, '') })} placeholder="100000" /></div>
              </div>
              <div className="champ"><label htmlFor="sdu">Durée habituelle (facultatif)</label><input id="sdu" value={service.duree} onChange={(e) => setService({ ...service, duree: e.target.value })} placeholder="1 à 2 heures" maxLength={40} /></div>
              <div className="grille2"><button className="btn btn-blanc btn-petit" onClick={() => setService(null)}>Annuler</button><button className="btn btn-vert btn-petit" onClick={enregistrerService}>Enregistrer</button></div>
            </div>
          ) : <button className="btn btn-blanc btn-petit" onClick={() => setService({ ...VIDE_SERVICE })}><Plus size={18} /> Ajouter un service</button>}
        </section>
      )}

      {/* Réalisations */}
      <section className="carte">
        <div className="section-titre-app"><h2>Mes réalisations</h2><span className="petit">{photos.length}</span></div>
        <p className="petit">Montrez vos meilleurs chantiers. Une photo avant / après rassure beaucoup les clients.</p>
        {realisation ? (
          <div className="ligne-devis" style={{ gap: 10 }}>
            <div className="grille2">
              {['avant', 'apres'].map((k) => (
                <label key={k} className="ajout-photo" style={{ position: 'relative', overflow: 'hidden' }}>
                  {realisation[k] ? <img src={URL.createObjectURL(realisation[k])} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /> : <><ImagePlus size={24} /><span>{k === 'avant' ? 'Avant (facultatif)' : 'Après (travail fini)'}</span></>}
                  <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setRealisation({ ...realisation, [k]: f }); }} />
                </label>
              ))}
            </div>
            {aJour && <div className="champ"><label htmlFor="rt">Titre</label><input id="rt" value={realisation.titre} onChange={(e) => setRealisation({ ...realisation, titre: e.target.value })} placeholder="Ex. : Salle de bain refaite à Kipé" maxLength={80} /></div>}
            {aJour && <div className="champ"><label htmlFor="rd">Description (facultatif)</label><textarea id="rd" rows={2} value={realisation.description} onChange={(e) => setRealisation({ ...realisation, description: e.target.value })} maxLength={500} /></div>}
            <div className="grille2"><button className="btn btn-blanc btn-petit" onClick={() => setRealisation(null)}>Annuler</button><button className="btn btn-vert btn-petit" disabled={envoi} onClick={enregistrerRealisation}>{envoi ? 'Envoi…' : 'Publier'}</button></div>
          </div>
        ) : <button className="btn btn-blanc btn-petit" onClick={() => setRealisation({ avant: null, apres: null, titre: '', description: '' })}><Plus size={18} /> Ajouter une réalisation</button>}
        <div className="galerie">
          {photos.map((ph) => (
            <div key={ph.id} className="realisation" style={{ position: 'relative', cursor: 'default' }}>
              <img src={ph.url} alt={ph.titre || ''} loading="lazy" />
              {ph.titre && <span>{ph.titre}</span>}
              {ph.avant_url && <span className="badge" style={{ position: 'absolute', top: 8, left: 8, padding: '3px 8px' }}>Avant / après</span>}
              <button className="vignette-retirer" onClick={() => supprimerPhoto(ph)} aria-label="Retirer"><X size={16} /></button>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

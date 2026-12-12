# Yawilink

Le client trouve un prestataire vérifié près de chez lui et le contacte en 2 clics, sans créer de compte.

Stack : Next.js 15 + Supabase.

## Pages

| Adresse | Pour qui | Rôle |
|---|---|---|
| `/` | Client | Choix du métier et de la commune |
| `/prestataires` | Client | Liste des prestataires vérifiés |
| `/p/[id]` | Client | Profil, photos, avis, contact WhatsApp |
| `/avis/[token]` | Client | Laisser un avis ou signaler un problème (lien unique) |
| `/pro/connexion` | Prestataire | Créer un compte / se connecter |
| `/pro/inscription` | Prestataire | Envoyer son dossier |
| `/pro` | Prestataire | Ses demandes |
| `/admin` | Admin | Valider les dossiers, voir les demandes, traiter les plaintes |

## Mise en route

1. Supabase › SQL Editor : exécuter `supabase/migrations/0001_init.sql`.
2. Créer son compte sur `/pro/connexion`, puis se donner les droits admin dans SQL Editor :
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'VOTRE_EMAIL';
   ```
3. Variables d'environnement (Vercel ou `.env.local`) : copier `.env.example`.
4. Local : `npm install` puis `npm run dev`.

Option : dans Supabase › Authentication › Sign In / Providers › Email, désactiver « Confirm email » pour que les prestataires n'aient pas à confirmer leur e-mail.

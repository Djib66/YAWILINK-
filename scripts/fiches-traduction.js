// Génère une fiche Word par langue (traductions/fiche-*.docx) à partir de lib/traductions.js
// Utilisation : node scripts/fiches-traduction.js
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, BorderStyle, LevelFormat, Footer, PageNumber, HeadingLevel,
} = require('docx');

// Lire lib/traductions.js (fichier en syntaxe « export ») sans outil de compilation
const source = fs.readFileSync(path.join(__dirname, '..', 'lib', 'traductions.js'), 'utf8')
  .replace(/export const /g, 'const ').replace(/export function /g, 'function ');
const { LANGUES, TEXTES } = new Function(`${source}; return { LANGUES, TEXTES };`)();

// Où chaque groupe de phrases apparaît, et les consignes de longueur
function contexte(cle) {
  if (cle.startsWith('nav_') || ['espace_prestataire'].includes(cle)) return 'Menu (mot court)';
  if (['appeler', 'appeler_24h', 'appeler_maintenant', 'demande_en_ligne', 'appeler_probleme'].includes(cle)) return 'Bouton (court)';
  if (cle.startsWith('pb_')) return 'Petit bouton : un problème (court)';
  if (cle.startsWith('titre_')) return 'Grand titre (les 3 morceaux se lisent ensemble)';
  if (cle.startsWith('badge_') || cle.startsWith('garantie_')) return 'Petite étiquette (court)';
  if (cle.startsWith('sit_') && cle.endsWith('_titre')) return 'Titre de carte';
  if (cle.startsWith('fin_titre')) return 'Grand titre de fin de page';
  if (cle.endsWith('_titre') || cle === 'situations_surtitre') return 'Titre';
  return 'Texte';
}

const VERT = '00875A';
const BORD = { style: BorderStyle.SINGLE, size: 4, color: 'C9CED6' };
const BORDS = { top: BORD, bottom: BORD, left: BORD, right: BORD };
// A4 portrait, marges 2 cm : largeur utile 11906 - 2*1134 = 9638
const LARGEURS = [500, 1900, 3600, 3638];

const p = (texte, opts = {}) => new Paragraph({ spacing: { after: 120 }, ...opts, children: [new TextRun({ text: texte, ...(opts.run || {}) })] });
const puce = (morceaux) => new Paragraph({
  numbering: { reference: 'puces', level: 0 }, spacing: { after: 80 },
  children: morceaux.map(([t, gras]) => new TextRun({ text: t, bold: !!gras })),
});

function cellule(texte, largeur, { entete = false, fond, gras = false, petit = false, hauteur } = {}) {
  return new TableCell({
    width: { size: largeur, type: WidthType.DXA },
    borders: BORDS,
    shading: fond ? { fill: fond, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 100, bottom: 100, left: 110, right: 110 },
    children: [new Paragraph({ children: [new TextRun({ text: texte, bold: entete || gras, size: petit ? 18 : 21, color: entete ? 'FFFFFF' : (petit ? '5B6170' : '14171F') })] })],
  });
}

function fiche(langue) {
  const lignes = Object.entries(TEXTES);
  const entete = new TableRow({
    tableHeader: true,
    children: ['N°', 'Où sur le site', 'Phrase en français', `Traduction en ${langue.nom.split(' (')[0]}`]
      .map((t, i) => cellule(t, LARGEURS[i], { entete: true, fond: VERT })),
  });
  const corps = lignes.map(([cle, t], i) => new TableRow({
    cantSplit: true,
    height: { value: 620, rule: 'atLeast' }, // de la place pour écrire à la main
    children: [
      cellule(String(i + 1), LARGEURS[0], { petit: true }),
      cellule(contexte(cle), LARGEURS[1], { petit: true }),
      cellule(t.fr, LARGEURS[2]),
      cellule(t[langue.code] || '', LARGEURS[3], { fond: 'FFFBEA' }),
    ],
  }));

  return new Document({
    creator: 'Yawilink',
    title: `Fiche de traduction — ${langue.nom}`,
    styles: {
      default: { document: { run: { font: 'Arial', size: 22 } } },
      paragraphStyles: [
        { id: 'Title', name: 'Title', basedOn: 'Normal', run: { font: 'Arial', size: 40, bold: true, color: '14171F' }, paragraph: { spacing: { before: 0, after: 120 }, keepNext: true } },
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Arial', size: 28, bold: true, color: VERT }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 0 } },
      ],
    },
    numbering: { config: [{ reference: 'puces', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Yawilink — Fiche de traduction ${langue.nom} — page `, size: 16, color: '5B6170' }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '5B6170' })] })] }) },
      children: [
        new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(`Fiche de traduction : ${langue.nom}`)] }),
        p("Yawilink est un service guinéen : on appelle un numéro 24h/24 et Yawilink envoie l'artisan vérifié le plus proche (mécanicien, plombier, électricien, coiffeur, cuisinier…). Le site va exister en français, soussou, pular et malinké. Merci de nous aider !"),
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Comment traduire')] }),
        puce([['Écrivez la traduction dans la '], ['colonne de droite (case jaune)', true], ['.']]),
        puce([['Utilisez la '], ['langue de tous les jours', true], [', celle que parlent les gens au marché ou en famille. Pas une langue trop savante.']]),
        puce([['Les '], ['boutons et petites étiquettes doivent rester courts', true], [' (2 à 5 mots).']]),
        puce([['Ne traduisez pas : '], ['Yawilink', true], [', les numéros de téléphone, « 24h/24 », « 7j/7 ».']]),
        puce([['Si un mot n\'a pas de bon équivalent (par exemple « application »), '], ['gardez le mot français', true], [' : c\'est mieux qu\'un mot que personne ne comprend.']]),
        puce([['Les 3 morceaux du grand titre (lignes 15 à 17) forment une seule phrase : « La solution à votre problème, tout près de vous. » Le morceau du milieu s\'affiche en vert.']]),
        puce([['Vous hésitez ? Écrivez votre proposition et ajoutez un '], ['?', true], [' : nous en parlerons ensemble.']]),
        puce([['Quand c\'est fini, renvoyez ce fichier (ou une photo de la feuille remplie) par WhatsApp.']]),
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(`Les ${lignes.length} phrases`)] }),
        new Table({ width: { size: 9638, type: WidthType.DXA }, columnWidths: LARGEURS, rows: [entete, ...corps] }),
        p('Traduit par : ____________________________________', { spacing: { before: 360, after: 200 } }),
        p('Téléphone : ______________________    Date : ________________', { spacing: { after: 120 } }),
      ],
    }],
  });
}

(async () => {
  const dossier = path.join(__dirname, '..', 'traductions');
  fs.mkdirSync(dossier, { recursive: true });
  for (const l of LANGUES.filter((x) => x.code !== 'fr')) {
    const nom = `fiche-traduction-${l.nom.split(' (')[1].replace(')', '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')}.docx`;
    fs.writeFileSync(path.join(dossier, nom), await Packer.toBuffer(fiche(l)));
    console.log('créé :', nom);
  }
})();

// Réduit une photo avant l'envoi (largeur max 1280 px, JPEG ~70 %).
// Une photo de téléphone passe de 3-5 Mo à ~200 Ko : important avec la 3G.
export async function compresserImage(fichier, tailleMax = 1280, qualite = 0.7) {
  const url = URL.createObjectURL(fichier);
  try {
    const img = await new Promise((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = ko;
      i.src = url;
    });
    const ratio = Math.min(1, tailleMax / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * ratio);
    canvas.height = Math.round(img.height * ratio);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', qualite));
    return blob || fichier;
  } catch {
    return fichier; // format non lisible par le navigateur : on envoie l'original
  } finally {
    URL.revokeObjectURL(url);
  }
}

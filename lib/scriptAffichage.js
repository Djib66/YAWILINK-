// Sans 'use client' : ce texte est mis dans la page par app/layout.jsx.
// Script lancé avant l'affichage : applique thème (choix gardé, sinon réglage du téléphone) et langue.
export const SCRIPT_AFFICHAGE = `(function(){try{var d=document.documentElement,t=localStorage.getItem('yawilink-theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'sombre':'clair';d.dataset.theme=t;var l=localStorage.getItem('yawilink-langue');if(l==='en')d.lang='en';}catch(e){}})();`;

/** @type {import('next').NextConfig} */
// YAWILINK_ZIP=1 : version statique pour un dépôt « glisser-déposer » sur Netlify (dossier out/).
const nextConfig = process.env.YAWILINK_ZIP === '1' ? { output: 'export' } : {};
export default nextConfig;

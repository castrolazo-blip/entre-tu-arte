// Si nos organizamos!: copias de index.html para /organizar/mi, /organizar/entrar y /organizar/panel.
// Así GitHub Pages responde 200 y la vista previa de WhatsApp muestra «Si nos organizamos!» (no la tienda).
// Todas llevan noindex: los enlaces son privados y no deben aparecer en Google.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const base = readFileSync('dist/index.html', 'utf8')
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function pagina(titulo, descripcion) {
  return base
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(titulo)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(descripcion)}" />\n    <meta name="robots" content="noindex, nofollow" />`)
    .replace(/<meta name="theme-color"[^>]*>/, '<meta name="theme-color" content="#0f766e" />')
    .replace(/<link rel="canonical"[^>]*>\n?\s*/, '')
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(titulo)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(descripcion)}" />`)
    .replace(/<meta property="og:site_name"[^>]*>/, '<meta property="og:site_name" content="Si nos organizamos!" />')
    .replace(/<meta property="og:url"[^>]*>\n?\s*/, '')
    .replace(/<meta property="og:image"[^>]*>\n?\s*/, '')
    .replace(/<script type="application\/ld\+json">.*?<\/script>\n?\s*/s, '')
    // Acceso directo en la pantalla de inicio: ícono propio y pantalla completa (el manifiesto lo arma la app)
    .replace(/<link rel="apple-touch-icon"[^>]*>/, '<link rel="apple-touch-icon" href="/organizar/apple-touch-icon.png" />\n    <meta name="apple-mobile-web-app-capable" content="yes" />\n    <meta name="mobile-web-app-capable" content="yes" />\n    <meta name="apple-mobile-web-app-title" content="Organizamos" />\n    <meta name="apple-mobile-web-app-status-bar-style" content="black" />')
}

mkdirSync('dist/organizar', { recursive: true })
writeFileSync('dist/organizar/mi.html', pagina('Si nos organizamos! · Tu enlace del evento',
  'Guardalo: sirve para todas las actividades del evento. Fecha, quién lleva qué, votaciones, fotos y juegos.'))
const admin = pagina('Si nos organizamos! · Administración', 'Panel del organizador.')
writeFileSync('dist/organizar/entrar.html', admin)
writeFileSync('dist/organizar/panel.html', admin)
writeFileSync('dist/organizar/tv.html', pagina('Si nos organizamos! · Modo TV', 'Pantalla del juego para la tele.'))
// Atajo para escribir en la tele: entretuarte.com/tv → pantalla de la TV (muestra el código para conectarla)
writeFileSync('dist/tv.html', '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Modo TV</title><meta http-equiv="refresh" content="0;url=/organizar/tv"><script>location.replace("/organizar/tv")</script><a href="/organizar/tv">Abrir Modo TV</a>')
console.log('Páginas de Si nos organizamos!: dist/organizar/{mi,entrar,panel,tv}.html')

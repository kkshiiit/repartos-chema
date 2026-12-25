// Revisión automática de las leyes de UX de Shitakoi (docs/LEYES-UX.md) sobre la versión web.
// Abre cada pantalla en un teléfono de 360 x 800, en claro y oscuro, con un equipo de prueba
// guardado en el teléfono y sin conexión al servidor (nada se manda a Supabase), saca una captura
// de cada una y revisa:
//  - Fitts: todo lo que se toca mide 48 x 48 o más (los links dentro de un párrafo no cuentan).
//  - Nada se sale de la pantalla por el costado (salvo filas que se deslizan a propósito).
//  - Textos cortados con «…» sin forma de leerlos enteros.
//  - Cada botón tiene un nombre para TalkBack.
// Deja capturas, hoja.jpg y revision-ux.txt en la carpeta de salida y termina con error si hay hallazgos.
// Uso: npm run build:web && node scripts/revision-ux.mjs <carpeta>
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2] || 'revision-ux';
const MIN = 48;
const BASE = 'http://127.0.0.1:8081';
fs.mkdirSync(OUT, { recursive: true });

const SESION = { code: 'PRUE-BAUX-0001', teamId: '00000000-0000-4000-8000-000000000001', teamName: 'Andamios de prueba', member: { id: 'm1', name: 'Ana Gómez' } };
const PANTALLAS = [
  ['hoy', '/'], ['alquileres', '/alquileres'], ['galpon', '/galpon'], ['mapa', '/mapa'],
  ['historial', '/historial'], ['mas', '/mas'], ['obra-nueva', '/obra/nueva'], ['cliente', '/cliente'],
  ['combos', '/combos'], ['configuracion', '/configuracion'], ['copias', '/copias'],
  ['disponibilidad', '/disponibilidad'], ['exportar', '/exportar'], ['guia', '/guia'],
  ['quien', '/quien'], ['resumen', '/resumen'],
];

const REVISAR = MIN => {
  const out = [];
  const W = document.documentElement.clientWidth;
  const enCarrusel = el => {
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const ox = getComputedStyle(e).overflowX;
      if ((ox === 'auto' || ox === 'scroll' || ox === 'hidden') && e.scrollWidth > e.clientWidth + 1) return true;
    }
    return false;
  };
  if (document.documentElement.scrollWidth > W + 1) {
    // Los que asoman primero: se salen pero su contenedor no.
    const sale = e => e.getBoundingClientRect().right > W + 1;
    const culpables = [...document.querySelectorAll('body *')]
      .filter(e => sale(e) && !enCarrusel(e) && getComputedStyle(e).position !== 'fixed' && !(e.parentElement && sale(e.parentElement)))
      .slice(0, 3)
      .map(e => e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0] + ' «' + e.textContent.trim().slice(0, 30) + '» hasta ' + Math.round(e.getBoundingClientRect().right));
    out.push('la página se sale de la pantalla por el costado (ancho ' + document.documentElement.scrollWidth + ')' + (culpables.length ? ': ' + culpables.join('; ') : ''));
  }
  const scope = document.body;
  const sel = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=switch], [role=link], [onclick], [tabindex]:not([tabindex="-1"])';
  const visto = new Set();
  const nombre = el => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('title') || el.value || el.placeholder || el.name || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const visible = el => {
    if (el.closest('[hidden], [inert]')) return false;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  for (const el of scope.querySelectorAll(sel)) {
    if (!visible(el)) continue;
    let t = el;
    // Una casilla o un botón de radio se toca por su etiqueta entera.
    if (el.matches('input[type=checkbox], input[type=radio]')) t = el.closest('label') || (el.id && document.querySelector('label[for="' + el.id + '"]')) || (el.parentElement && el.parentElement.closest('[role=switch], [role=checkbox], [role=button]')) || el;
    if (visto.has(t)) continue;
    visto.add(t);
    const r = t.getBoundingClientRect();
    const cs = getComputedStyle(t);
    const quien = t.tagName.toLowerCase() + ' «' + (nombre(t) || '(sin nombre)') + '»';
    // Links en medio de un párrafo: no cuentan para Fitts (WCAG 2.5.8 los exceptúa).
    const enLinea = t.tagName === 'A' && cs.display === 'inline' && t.parentElement && [...t.parentElement.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!enLinea && (r.width + 0.5 < MIN || r.height + 0.5 < MIN)) out.push('[Fitts] ' + quien + ' mide ' + Math.round(r.width) + ' x ' + Math.round(r.height) + ', menos de ' + MIN + ' x ' + MIN);
    // En una fila que se desliza de costado (carrusel hecho a propósito) puede quedar cortado.
    if ((r.left < -1 || r.right > W + 1) && !enCarrusel(t)) out.push(quien + ' se sale de la pantalla por el costado');
    if (t.matches('button, a, [role=button]') && !nombre(t) && !t.querySelector('img[alt]:not([alt=""])')) out.push('botón sin nombre para TalkBack (' + t.outerHTML.slice(0, 60) + ')');
  }
  for (const el of scope.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1 && visible(el) && !el.title)
      out.push('texto cortado con «…» sin forma de leerlo entero: «' + el.textContent.trim().slice(0, 40) + '»');
  }
  return out;
};

const servidor = spawn(process.execPath, ['scripts/serve.mjs'], { stdio: 'ignore' });
const esperar = ms => new Promise(r => setTimeout(r, ms));
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(BASE)).ok) break; } catch {}
    await esperar(200);
  }
  const browser = await chromium.launch();
  const hallazgos = new Map();
  let n = 0;
  for (const tema of ['light', 'dark']) {
    for (const [conEquipo, lista] of [[false, [['bienvenida', '/']]], [true, PANTALLAS]]) {
      const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, colorScheme: tema, locale: 'es-AR', hasTouch: true, isMobile: true });
      // Sin servidor: lo que se hace queda en el teléfono y no llega a ningún equipo de verdad.
      await ctx.route(/supabase\.co/, r => r.abort());
      if (conEquipo) await ctx.addInitScript(s => { if (!localStorage.getItem('chema2:session')) localStorage.setItem('chema2:session', s); }, JSON.stringify(SESION));
      const p = await ctx.newPage();
      for (const [nombre, ruta] of lista) {
        await p.goto(BASE + ruta);
        await esperar(1500);
        const archivo = (tema === 'light' ? 'claro' : 'oscuro') + '-' + String(n % (PANTALLAS.length + 1)).padStart(2, '0') + '-' + nombre + '.png';
        n++;
        await p.screenshot({ path: path.join(OUT, archivo), animations: 'disabled', caret: 'hide' });
        for (const h of await p.evaluate(REVISAR, MIN)) {
          const v = hallazgos.get(h) || [];
          v.push(archivo);
          hallazgos.set(h, v);
        }
      }
      await ctx.close();
    }
  }
  const fotos = fs.readdirSync(OUT).filter(f => f.endsWith('.png')).sort();
  const hoja = await browser.newPage({ viewport: { width: 1480, height: 800 } });
  await hoja.setContent('<body style="margin:0;background:#888;font:11px sans-serif;display:grid;grid-template-columns:repeat(8,180px);gap:4px">' +
    fotos.map(f => '<div><div style="color:#fff">' + f + '</div><img width="180" src="data:image/png;base64,' + fs.readFileSync(path.join(OUT, f)).toString('base64') + '"></div>').join('') + '</body>');
  await hoja.screenshot({ path: path.join(OUT, 'hoja.jpg'), type: 'jpeg', quality: 70, fullPage: true });
  await browser.close();
  let txt = 'Revisión de las leyes de UX (docs/LEYES-UX.md)\nPantallas revisadas: ' + n + '\nHallazgos distintos: ' + hallazgos.size + '\n\n';
  for (const [h, v] of hallazgos) txt += '- ' + h + ' (' + v.length + ' vez/veces, en ' + v.slice(0, 4).join(', ') + (v.length > 4 ? '…' : '') + ')\n';
  if (!hallazgos.size) txt += 'Sin hallazgos. Igual mirá las capturas con la lista de chequeo.\n';
  fs.writeFileSync(path.join(OUT, 'revision-ux.txt'), txt);
  console.log(txt);
  if (hallazgos.size && !process.argv.includes('--sin-cortar')) process.exitCode = 1;
} finally {
  servidor.kill();
}

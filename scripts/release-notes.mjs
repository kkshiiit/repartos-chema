// Arma las notas del Release con la sección de la versión en docs/CAMBIOS.md y el SHA-256 del APK.
import { readFileSync } from 'node:fs';
const [version, sha64, sha32] = process.argv.slice(2);
const text = readFileSync(new URL('../docs/CAMBIOS.md', import.meta.url), 'utf8');
const start = text.indexOf(`## ${version} `);
let body = 'Nueva versión de Chema Andamios.';
if (start >= 0) {
  const rest = text.slice(start);
  const next = rest.indexOf('\n## ', 3);
  body = (next > 0 ? rest.slice(0, next) : rest).split('\n').slice(1).join('\n').trim();
}
console.log(`${body}

**¿Cuál bajo?** \`64bits\` para casi todos los teléfonos (desde 2017). \`32bits\` sólo si el teléfono es muy viejo y el otro no se instala. Ambos piden Android 7.0 o más nuevo.

SHA-256 64 bits: \`${sha64}\`
SHA-256 32 bits: \`${sha32 || '—'}\``);

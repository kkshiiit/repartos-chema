// Compila el APK de Chema Andamios (uno solo, con 64 y 32 bits) y verifica paquete, versión y firma.
// Con --aab compila en cambio el paquete para Google Play (.aab), firmado con la misma clave (ver docs/google-play).
// Requiere JDK 21 (+ JDK 17 para plugins de Gradle), ANDROID_HOME con SDK 36, build-tools 36.0.0,
// NDK 27.1.12297006, CMake 3.22.1 y el secreto CHEMA_FIRMA_CLAVE (ver docs/PUBLICAR.md).
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const aab = process.argv.includes('--aab');
/** Huella SHA-256 del certificado propio de la app (firma/chema-andamios.jks.enc). */
const EXPECTED_CERT = '72f8966185eea6bc544dc2d918991990760ac021a1f82e21fd3e8bace02af0f4';
const sdk = process.env.ANDROID_HOME;
if (!sdk || !existsSync(sdk)) throw new Error('Configurá ANDROID_HOME con el SDK de Android.');
const password = process.env.CHEMA_FIRMA_CLAVE;
if (!password) throw new Error('Falta CHEMA_FIRMA_CLAVE: sin la clave no se puede firmar el APK.');

// La clave se descifra fuera del proyecto y se borra al terminar.
const work = join(tmpdir(), `chema-firma-${process.pid}`);
mkdirSync(work, { recursive: true, mode: 0o700 });
const keystore = join(work, 'chema-andamios.jks');
const env = { ...process.env, NODE_ENV: 'production', EXPO_NO_TELEMETRY: '1', CHEMA_KEYSTORE: keystore };
const run = (cmd, args, cwd = root) => {
  const r = spawnSync(cmd, args, { cwd, env, stdio: 'inherit' });
  if (r.status !== 0) {
    rmSync(work, { recursive: true, force: true });
    process.exit(r.status || 1);
  }
};
const out = (cmd, args) => spawnSync(cmd, args, { cwd: root, env, encoding: 'utf8' }).stdout || '';
try {
  run('openssl', [
    'enc', '-d', '-aes-256-cbc', '-pbkdf2', '-iter', '200000',
    '-in', join(root, 'firma/chema-andamios.jks.enc'), '-out', keystore, '-pass', 'env:CHEMA_FIRMA_CLAVE',
  ]);
  run('npx', ['--no-install', 'expo', 'prebuild', '--platform', 'android', '--no-install']);
  const task = aab ? 'bundleRelease' : 'assembleRelease';
  run('./gradlew', [task, '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a', '--max-workers=3'], join(root, 'android'));
} finally {
  rmSync(work, { recursive: true, force: true });
}

const app = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).expo;
const dist = join(root, 'dist-native');
mkdirSync(dist, { recursive: true });

if (aab) {
  // Google Play: verifica que el .aab tenga la firma de la app y el paquete correcto.
  const bundle = join(root, 'android/app/build/outputs/bundle/release/app-release.aab');
  if (!existsSync(bundle)) throw new Error('No se generó el .aab.');
  const certs = out('keytool', ['-printcert', '-jarfile', bundle]).replace(/:/g, '').toLowerCase();
  if (!certs.includes(EXPECTED_CERT)) throw new Error('La firma del .aab no es la de la app.');
  const manifest = spawnSync('unzip', ['-p', bundle, 'base/manifest/AndroidManifest.xml'], { encoding: 'latin1' }).stdout || '';
  if (!manifest.includes(app.android.package)) throw new Error('Paquete inesperado en el .aab.');
  const target = join(dist, `chema-andamios-${app.version}.aab`);
  copyFileSync(bundle, target);
  console.log(`AAB verificado para Google Play: ${target}`);
  console.log(`${app.android.package} ${app.version} (code ${app.android.versionCode})`);
  process.exit(0);
}

const tools = join(sdk, 'build-tools/36.0.0');
const dir = join(root, 'android/app/build/outputs/apk/release');
const apk = join(dir, 'app-release.apk');
const certs = out(join(tools, 'apksigner'), ['verify', '--print-certs', apk]);
const badging = out(join(tools, 'aapt2'), ['dump', 'badging', apk]);
if (!certs.includes(EXPECTED_CERT)) throw new Error('La firma del APK no es la de la app.');
if (!badging.includes(`name='${app.android.package}'`) || !badging.includes(`versionName='${app.version}'`))
  throw new Error('Paquete o versión inesperados en el APK.');
if (!badging.includes("native-code: 'arm64-v8a' 'armeabi-v7a'"))
  throw new Error('El APK no trae las dos arquitecturas (64 y 32 bits).');
const target = join(dist, `chema-andamios-${app.version}.apk`);
copyFileSync(apk, target);
console.log(`APK verificado: ${target}`);
console.log(`${app.android.package} ${app.version} (code ${app.android.versionCode})`);

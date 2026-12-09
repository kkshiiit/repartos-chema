// Compila el APK de Chema Andamios (uno solo, con 64 y 32 bits) y verifica paquete, versión y firma.
// Requiere JDK 21 (+ JDK 17 para plugins de Gradle), ANDROID_HOME con SDK 36, build-tools 36.0.0,
// NDK 27.1.12297006, CMake 3.22.1 y el secreto CHEMA_FIRMA_CLAVE (ver docs/PUBLICAR.md).
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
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
  run('./gradlew', ['assembleRelease', '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a', '--max-workers=3'], join(root, 'android'));
} finally {
  rmSync(work, { recursive: true, force: true });
}

const app = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).expo;
const tools = join(sdk, 'build-tools/36.0.0');
const dir = join(root, 'android/app/build/outputs/apk/release');
const dist = join(root, 'dist-native');
mkdirSync(dist, { recursive: true });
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

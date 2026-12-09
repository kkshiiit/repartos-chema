// Firma propia. Un solo APK con 64 y 32 bits (arm64-v8a + armeabi-v7a): cada teléfono usa el suyo.
// La clave vive cifrada en firma/chema-andamios.jks.enc; scripts/build-android.mjs la descifra con el
// secreto CHEMA_FIRMA_CLAVE y deja su ruta en CHEMA_KEYSTORE. Sin esa variable no se puede firmar.
const { withAppBuildGradle } = require('expo/config-plugins');

const SIGNING = `
    signingConfigs {
        release {
            if (System.getenv('CHEMA_KEYSTORE')) {
                storeFile file(System.getenv('CHEMA_KEYSTORE'))
                storePassword System.getenv('CHEMA_FIRMA_CLAVE')
                keyAlias 'chema-andamios'
                keyPassword System.getenv('CHEMA_FIRMA_CLAVE')
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (c) => {
    let g = c.modResults.contents;
    if (!g.includes("System.getenv('CHEMA_KEYSTORE')")) {
      g = g.replace(/\n {4}signingConfigs \{/, SIGNING);
      // Sólo la variante release usa la firma propia; debug sigue con la de desarrollo.
      g = g.replace(
        /(release \{[^{}]*?)signingConfig signingConfigs\.debug/,
        '$1signingConfig signingConfigs.release',
      );
    }
    c.modResults.contents = g;
    return c;
  });
};

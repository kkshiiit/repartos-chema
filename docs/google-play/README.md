# Subir Chema Andamios a Google Play

Todo lo que se puede dejar listo de antemano está en esta carpeta. Publicar, crear la cuenta de desarrollador y aceptar las condiciones de Google lo hace el responsable.

Revisión del 13/12/2026, versión 1.5.1 (código 24).

## Qué ya cumple

| Requisito de Google Play | Estado |
|---|---|
| Android de destino 16 (API 36), obligatorio desde el 31/08/2026 | ✅ Expo 57 / React Native 0.86 compila con `targetSdk 36` |
| Android mínimo | ✅ 7.0 (API 24) |
| Paquete único | ✅ `com.grupochema.repartos` (no se puede cambiar después de publicar) |
| Formato **.aab** (Google Play no acepta APK para apps nuevas) | ✅ `npm run build:aab` y la acción **Paquete para Google Play** |
| Firma | ✅ La misma clave del APK (`firma/chema-andamios.jks.enc`), ver «Firma» abajo |
| Permisos | ✅ Sólo ubicación mientras se usa, cámara, avisos, vibración e internet. Sin ubicación en segundo plano, sin acceso a todas las fotos, sin alarmas exactas, sin micrófono |
| 64 bits | ✅ arm64-v8a + armeabi-v7a |
| Sin publicidad, analítica ni rastreadores | ✅ |
| Política de privacidad | ✅ [PRIVACIDAD.md](../PRIVACIDAD.md) (falta completar el correo de contacto) |
| Ficha de la tienda | ✅ [FICHA.md](FICHA.md) |
| Formularios de la consola (seguridad de los datos, clasificación, público) | ✅ Respuestas en [FORMULARIOS.md](FORMULARIOS.md) |
| Ícono 512×512, gráfico destacado 1024×500 y capturas | ✅ En [imagenes/](imagenes) (las capturas conviene rehacerlas, ver abajo) |

## Qué falta y es del responsable

1. **Cuenta de Google Play Console** (pago único de 25 USD). Dos opciones:
   - **Organización** (a nombre de la empresa): pide un número D-U-N-S (gratis, tarda días o semanas). No exige la prueba de 14 días.
   - **Personal**: más rápida, pero antes de publicar hay que hacer una **prueba cerrada con al menos 12 personas durante 14 días seguidos** (el equipo puede ser parte de esos 12). Después se pide el acceso a producción y Google tarda hasta 7 días en revisarlo.
2. **Correo de contacto público** para la ficha y la política de privacidad: reemplazar `[CORREO DE CONTACTO]` en `docs/PRIVACIDAD.md` y en `FICHA.md`.
3. **Capturas nuevas desde un teléfono** (recomendado): las de `imagenes/capturas/` son válidas pero chicas (430×860) y muestran equipos de prueba «QA». Google recomienda al menos 4 capturas de 1080×1920. Sacarlas con un equipo de ejemplo, sin datos reales de clientes.
4. **Aceptar las condiciones, firmar las declaraciones y publicar** en la consola.

## Firma: usar la misma clave que el APK

Así los teléfonos que hoy tienen la app instalada desde GitHub pueden pasar a la versión de Google Play **sin desinstalar**, y la firma sigue siendo `72f89661…2af0f4`.

Al crear la app en la consola: *Prueba y lanzamiento → Configuración → Integridad de la app → Firma de apps de Play → Usar otra clave → «Exportar y subir una clave de un almacén de claves Java»*. La consola da la herramienta PEPK y una clave de cifrado. En una computadora:

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in firma/chema-andamios.jks.enc -out chema-andamios.jks
java -jar pepk.jar --keystore=chema-andamios.jks --alias=chema-andamios --output=salida.zip \
  --include-cert --rsa-aes-encryption --encryption-key-path=clave-de-cifrado.pem
rm chema-andamios.jks
```

Pide la clave `CHEMA_FIRMA_CLAVE` dos veces (almacén y clave). Subir `salida.zip` en la consola. Esa misma clave queda como **clave de subida**, así que el .aab de la acción se acepta sin cambios.

Si se elige que Google genere una clave nueva, la app de Play tendrá otra firma y los teléfonos actuales tendrían que desinstalar la de GitHub para instalar la de Play.

## Generar el .aab

*Actions → Paquete para Google Play → Run workflow* → aprobar en **publicacion**. En unos 20 minutos queda el archivo `chema-andamios-X.Y.Z.aab` en *Artifacts* de esa ejecución (30 días). No crea Release ni publica nada.

Cada subida a Google Play necesita un `versionCode` mayor que el anterior (`app.json → android.versionCode`, hoy 24). Si el mismo número ya se usó para un APK de GitHub no importa: Google sólo compara con lo que se subió a Play.

## Pasos en la consola, en orden

1. Crear la app: nombre «Chema Andamios», idioma español (Latinoamérica), App, Gratis.
2. Configurar la firma (sección anterior).
3. *Contenido de la app*: política de privacidad, acceso a la app, anuncios, clasificación, público objetivo, seguridad de los datos, eliminación de cuenta. Respuestas en [FORMULARIOS.md](FORMULARIOS.md).
4. *Ficha principal*: textos de [FICHA.md](FICHA.md) e imágenes de `imagenes/`.
5. *Prueba cerrada* (cuenta personal: 12 personas, 14 días) o *Prueba interna* para probar primero.
6. Subir el .aab, revisar el informe previo al lanzamiento y enviar a revisión.

## Pendiente que puede pedir Google

- **Borrar el equipo.** Si Google considera que el equipo es una «cuenta», exige poder pedir su eliminación desde la app y desde la web. Hoy se puede pedir por correo (ver PRIVACIDAD.md) y desde la app sólo se puede salir del equipo, sacar personas o empezar de cero. Si la revisión lo marca, hay que agregar «Borrar equipo» en la app y en el servidor.

# Publicar una versión nueva

Las versiones se publican con una acción de GitHub (**Publicar versión**): compila el APK en los servidores de GitHub, verifica la firma, el paquete y la versión, y crea el Release con el APK adjunto. **Nada se publica sin la aprobación del responsable.**

## Cómo es cada publicación

1. Se prepara la versión (código, `app.json` con la versión nueva y `docs/CAMBIOS.md`) y se fusiona a `main`.
2. Se inicia **Publicar versión** (lo hace Claude, o vos desde *Actions → Publicar versión → Run workflow*).
3. GitHub te avisa por mail y en la app de GitHub: **"Review pending deployments"** → tildar **publicacion** → **Approve and deploy**.
4. En unos 20 minutos aparece el Release `vX.Y.Z` con **un solo APK** para todos los teléfonos (64 y 32 bits), sus notas y su SHA-256. Pide Android 7.0 o más nuevo.

Si la versión de `app.json` ya está publicada, la acción se detiene sin tocar nada.

## Configuración (una sola vez)

1. **Entorno con aprobación:** *Settings → Environments → New environment* → nombre `publicacion` → **Configure environment** → tildar **Required reviewers** → agregarte → **Save protection rules**.
2. **Permisos de las acciones:** *Settings → Actions → General* → *Workflow permissions* → **Read and write permissions** → **Save**.

3. **Clave de firma:** *Settings → Environments → publicacion → Add environment secret* → nombre `CHEMA_FIRMA_CLAVE` → la clave de 40 caracteres que te pasó Claude. Sin este secreto la publicación se detiene.
4. **Copia externa (opcional, recomendado):** *Settings → Secrets and variables → Actions → New repository secret*:
   - `CHEMA_CODIGO`: el código del equipo (Más → Compartir código).
   - `CHEMA_COPIA_CLAVE`: una contraseña larga que inventes y guardes aparte (sirve para abrir las copias).

## Firma del APK

- La clave propia está **cifrada** en `firma/chema-andamios.jks.enc` (AES-256). Sin `CHEMA_FIRMA_CLAVE` no sirve de nada.
- Huella SHA-256 del certificado: `72:F8:96:61:85:EE:A6:BC:54:4D:C2:D9:18:99:19:90:76:0A:C0:21:A1:F8:2E:21:FD:3E:8B:AC:E0:2A:F0:F4`. `scripts/build-android.mjs` rechaza cualquier APK con otra firma.
- **Guardá una copia de la clave fuera de GitHub** (por ejemplo en un gestor de contraseñas). Si se pierde, la app no se puede actualizar: habría que desinstalar en todos los teléfonos.
- Desde la 1.5.0 la firma cambió: el paso de 1.4.0 a 1.5.0 pide **desinstalar e instalar** una sola vez. Las siguientes se instalan encima.

## Copia externa

La acción **Copia externa semanal** (lunes 03:41) baja todo el equipo, lo arma en el mismo formato de «Exportar copia» (con fotos) y lo guarda **cifrado** como archivo de esa ejecución por 90 días.

Para usar una copia: *Actions → Copia externa semanal → la ejecución → Artifacts → copia-cifrada*, y descifrarla en una computadora:

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in chema-copia-AAAA-MM-DD.json.enc -out chema-copia.json
```

Después, en la app: **Más → Exportar e importar copia → Elegir copia**.

## Servidor siempre activo

**Mantener servidor activo** consulta la base cada 4 horas (`c2_ping`). Si el servidor está pausado, **lo reactiva solo**, espera a que arranque y vuelve a probar. Si no puede, GitHub manda un mail.

Para que pueda reactivarlo necesita el secreto `SUPABASE_ACCESS_TOKEN` (*Settings → Secrets and variables → Actions → New repository secret*). Crealo en supabase.com → tu perfil → **Access Tokens** → **Generate new token**, con un nombre como «GitHub mantener servidor». Ese token da acceso a tu cuenta de Supabase: no lo uses para otra cosa y, si se filtra, revocalo y creá otro.

## Revisión automática

La acción **Revisión** corre tipos, lint y pruebas en cada pull request y en cada cambio de `main`. Si algo falla, aparece una ✗ roja en el pull request.

## Google Play (para más adelante)

Todo lo necesario para subir la app a Google Play está en [google-play/README.md](google-play/README.md): el paquete `.aab` (acción **Paquete para Google Play** o `npm run build:aab`), la ficha, la política de privacidad y las respuestas de la consola. Publicar sigue siendo decisión del responsable.

## Costo

Gratis dentro del plan de GitHub (2.000 minutos por mes en repositorios privados). Cada publicación usa unos 20–25 minutos y cada revisión unos 3.

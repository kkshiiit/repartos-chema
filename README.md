<p align="center">
  <img src="assets/brand/chema-andamios.png" width="140" alt="Chema Andamios" />
</p>

<h1 align="center">Chema Andamios</h1>

<p align="center">
  <a href="https://github.com/kkshiiit/repartos-chema/releases/latest"><img src="https://img.shields.io/github/v/release/kkshiiit/repartos-chema?label=versi%C3%B3n&style=flat-square&color=d7263d" alt="Última versión"></a>
  <img src="https://img.shields.io/badge/Android-7%2B-3ddc84?style=flat-square&logo=android&logoColor=white" alt="Android 7 o más nuevo">
  <img src="https://img.shields.io/badge/equipo-sincronizado-5c564d?style=flat-square" alt="Equipo sincronizado">
  <img src="https://img.shields.io/badge/software-privado-1b1b1b?style=flat-square" alt="Software privado">
</p>

<p align="center">
  <b>Entregas, retiros, depósito y viajes de andamios, con todo el equipo al día en el teléfono.</b><br/>
  Cada cambio queda registrado con quién y cuándo, y los tickets salen listos para el cliente. Funciona sin señal.
</p>

<p align="center">
  <a href="https://github.com/kkshiiit/repartos-chema/releases/latest"><img src="https://img.shields.io/badge/Descargar_APK-Android-d7263d?style=for-the-badge&logo=android&logoColor=white" alt="Descargar el APK de Chema Andamios" height="44"></a>
</p>

<p align="center">
  <a href="descargas/LEEME.md"><b>Descargar APK</b></a> ·
  <a href="docs/MANUAL.md">Manual de uso</a> ·
  <a href="docs/ARQUITECTURA.md">Arquitectura</a> ·
  <a href="docs/SEGURIDAD.md">Seguridad</a> ·
  <a href="docs/CAMBIOS.md">Cambios</a> ·
  <a href="docs/PUBLICAR.md">Publicar</a> ·
  <a href="docs/PRIVACIDAD.md">Privacidad</a>
</p>

---

<p align="center">
  <img src="docs/capturas/02b-inicio-con-datos-sol.png" width="230" alt="Hoy, modo Sol: lo atrasado primero y lo de hoy después" />
</p>

## Uso

1. La primera persona toca **Crear un equipo nuevo**. El resto entra con **Unirme a un equipo** y el código (Más → Compartir código).
2. Cada uno elige su nombre. No hay contraseñas.
3. En **Hoy** ves lo atrasado, lo de hoy y lo hecho. Entregás o retirás de un toque.
4. Mandás el ticket al cliente por WhatsApp o PDF, y el **Viaje** del día se abre ordenado en Google Maps.

## Contenido

- [Qué hace](#qué-hace)
- [Instalar](#instalar)
- [Privacidad y seguridad](#privacidad-y-seguridad)
- [Qué no hace](#qué-no-hace)
- [Para desarrollar](#para-desarrollar)
- [Autor](#autor)
- [Licencia](#licencia)

## Qué hace

| | |
|---|---|
| **Hoy** | Primera pantalla: lo atrasado primero, lo de hoy después y lo hecho tildado, con «Faltan 2 de 4». Entregar y retirar de un toque. |
| **Equipo sincronizado** | Todos los teléfonos con el mismo código de equipo ven y cargan los mismos datos. Funciona sin señal y sincroniza solo. |
| **Ingreso por nombre** | Cada persona elige su nombre; no hay contraseñas. |
| **Auditoría** | Cada cambio queda registrado con persona, fecha, hora y materiales movidos. No se puede borrar desde la app. |
| **Alquileres** | Cliente, carga tipo catálogo, entrega y retiro por pasos, faltantes/daños, traslado entre obras, reingreso, fotos, ubicación pegando el enlace de Maps y recordatorios. |
| **Depósito** | Stock en depósito, en obra, en taller y perdido; ajustes y movimientos con motivo. |
| **Viaje** | Recorrido del día ordenado y abierto en Google Maps. |
| **Tickets** | PDF profesional, WhatsApp al cliente, texto, Word o Excel. |
| **Copias** | Exportar/importar todo en JSON (con fotos y auditoría). |
| **Sol y Noche** | Tema de alto contraste para la calle y tema oscuro. |
| **Guía** | Guía de uso por secciones dentro de la app, exportable en PDF. |

<p align="center">
  <img src="docs/capturas/02b-inicio-con-datos-sol.png" width="230" alt="Hoy, modo Sol" />
  <img src="docs/capturas/06-inicio-noche.png" width="230" alt="Alquileres, modo Noche" />
  <img src="docs/capturas/04-ticket-formatos.png" width="230" alt="Compartir ticket" />
</p>

## Instalar

1. Bajá `chema-andamios-<versión>.apk` de la [última versión](https://github.com/kkshiiit/repartos-chema/releases/latest). Sirve para todos los teléfonos con **Android 7.0 o más nuevo**.
2. Abrilo en el teléfono y permití la instalación desde esa app (navegador, WhatsApp o Archivos).
3. **Google Play Protect puede avisar** que la app es desconocida, porque todavía no está en Play Store. Tocá "Más detalles" y "Instalar de todas formas".
4. La primera persona toca **Crear un equipo nuevo**. El resto toca **Unirme a un equipo** y pone el código (Más → Compartir código). Después cada uno elige su nombre.

Para pasar de la 1.4.0 o anterior, y para verificar el archivo con su SHA-256, mirá [descargas/LEEME.md](descargas/LEEME.md).

## Privacidad y seguridad

- No hay cuentas ni contraseñas: un **código de equipo** da acceso a los datos de ese equipo, y el servidor guarda solo su huella (hash), nunca el código.
- Si el código se filtra, el responsable lo cambia desde Ajustes y el anterior deja de funcionar al instante.
- Solo HTTPS. La app pide ubicación, cámara y fotos solo cuando las usás.
- Sin publicidad, analítica ni rastreadores.

Todo el detalle en [docs/SEGURIDAD.md](docs/SEGURIDAD.md).

## Qué no hace

- La auditoría no se puede borrar desde la app.
- El nombre identifica a la persona, pero no es una contraseña: compartí el código solo con el personal.
- No es una app pública: es el sistema de trabajo de Chema Andamios.

## Para desarrollar

### Estructura

```
app/                 Pantallas (Expo Router)
src/
  components/        Componentes de interfaz
  context/           Sesión (equipo + nombre), inventario sincronizado, tema, avisos
  sync/              Sincronización: API del servidor, almacenamiento local, cola y réplica
  domain/            Reglas de negocio puras (motor de operaciones, validaciones)
  documents/         Generadores de remito Word y reporte Excel
  services/          Fotos, archivos, copias, tickets, viaje, avisos
  data/              Lectura de datos de la app anterior (migración)
  theme/             Colores y tipografía (Sol / Noche)
supabase/migrations/ Esquema y funciones del servidor
tests/               Pruebas unitarias (Vitest) y de punta a punta (Playwright)
scripts/             Compilación web/Android, servidor local, limpieza de QA, respaldo
descargas/           Cómo descargar el APK (publicado en GitHub Releases)
docs/                Manual, arquitectura, seguridad, cambios y capturas
```

### Comandos

Requisitos: Node 22+, npm. Para Android: JDK 21 (y JDK 17 para plugins de Gradle), Android SDK 36, build-tools 36.0.0, NDK 27.1.12297006, CMake 3.22.1.

```bash
npm ci
npm run check                 # tipos + lint + pruebas unitarias
npm run build:web && npm run preview   # versión web de prueba en http://localhost:8081
npm run test:ui -- --trace off         # recorrido real con dos teléfonos (crea equipos "QA …")
npm run test:ux               # leyes de UX: todas las pantallas, claro y oscuro (después de build:web)
npm run qa:cleanup            # borra los equipos "QA …" (requiere SUPABASE_ACCESS_TOKEN)
npm run build:android         # APK ARM64 verificado (firma, paquete y versión)
# Publicar: GitHub Actions → «Publicar versión» (con aprobación). Ver docs/PUBLICAR.md
```

Todo cambio visible sigue las [leyes de UX de Shitakoi](docs/LEYES-UX.md). `npm run test:ux` abre todas las pantallas en un celular de 360 x 800, claro y oscuro, sin tocar el servidor, y falla si algo que se toca mide menos de 48, si algo se sale de la pantalla o si un botón no tiene nombre. En cada pull request corre solo.

No hay variables de entorno obligatorias ni claves secretas en el proyecto. Ver [Seguridad](docs/SEGURIDAD.md).

## Autor

Hecha por **[kkshiiit](https://github.com/kkshiiit)** para Chema Andamios.

<sub>Desarrollada por <b>Shitakoi 下恋</b>, apps chiquitas hechas con cuidado.</sub>

## Licencia

Software privado de Chema Andamios. Todos los derechos reservados.

# Registro de cambios

## 1.5.1 — 09/12/2026

- **Llevar más material** a un alquiler ya entregado (⋮ en el alquiler): las piezas salen del depósito y se suman a la obra.
- **Retiro parcial** (⋮ en el alquiler): se retira sólo una parte y lo demás sigue alquilado.
- Ambas quedan en la Auditoría con quién lo hizo. **Actualizar todos los teléfonos** a esta versión: una versión anterior no entiende estos dos movimientos.
- Se instala encima de la 1.5.0.

## 1.5.0 — 09/12/2026

> **Esta vez hay que desinstalar la versión anterior e instalar la nueva** (una sola vez), porque la app ahora tiene firma propia. Antes, en cada teléfono, verificá que arriba diga **Sincronizado**: los datos están en el servidor y vuelven solos al entrar con el código del equipo.

- **Firma propia:** nadie más puede fabricar una «actualización» de la app.
- **Un solo APK para todos los teléfonos**, también los viejos de 32 bits (desde Android 7.0).
- **Fotos fuera de la base de datos** (Supabase Storage): la base ya no se llena con fotos. Las fotos anteriores se siguen viendo.
- **Copia externa semanal y cifrada** en GitHub, en el mismo formato de «Exportar copia».
- **Servidor siempre activo:** la consulta pasa a ser diaria (el 5/12 el servidor llegó a pausarse porque GitHub se salteó una ejecución).

## 1.4.0 — 30/11/2026

**Nuevo**
- **Cobros**: precio del alquiler, pagos (efectivo, transferencia u otro) y saldo. Se ve en el detalle, en la tarjeta («Debe $») y en el ticket.
- **Avisar para mañana** (en Hoy): mensaje de WhatsApp listo para cada cliente con entrega o retiro al día siguiente; queda tildado para todo el equipo.
- **¿Qué hay para una fecha?** (Depósito): disponibilidad de cada pieza contando lo que vuelve y lo que sale.
- **Historial del cliente**: todos sus alquileres, saldo y faltantes.
- **Resumen de la semana** (Más): entregas, retiros, roturas, pérdidas, cobrado y quién debe; se comparte por WhatsApp.
- **Pedir foto al entregar** (Más, para todo el equipo): la entrega pide una foto antes de confirmar.
- **Tablet**: lista y detalle lado a lado en Alquileres; Hoy en dos columnas.
- La lista «Terminá de configurar» se puede cerrar con ✕ y no vuelve a aparecer.

**Arreglos**
- Entregar tarde ya no falla: si el retiro previsto ya pasó, la fecha arranca en hoy y avisa.
- «Entregar» sin materiales cargados ahora dice «Preparar carga» y la abre.
- Los alquileres sin fecha aparecen en Hoy («Sin fecha» → Poner fecha).
- La fecha de retiro al entregar se elige con calendario.
- «Terminá de configurar» se actualiza al volver a la pantalla.
- En modo Sol, la hora y los íconos del teléfono se ven en blanco sobre la franja oscura.

Compatibilidad: los teléfonos con la versión anterior siguen funcionando; ven los cobros y avisos sólo como líneas de la Auditoría hasta actualizar.

## 1.3.0 — 28/11/2026

Rediseño completo de la interfaz, pensado para encontrar todo rápido y leerlo en la calle.

- **Pantalla Hoy** (nueva, primera pestaña): lo atrasado primero, lo de hoy después y lo hecho tildado, con «Faltan 2 de 4» y barra de progreso. Botones **Entregar** y **Retirar** directos. Lista *Terminá de configurar* para equipos nuevos.
- **Cinco pestañas** abajo, como en las apps de todos los días: Hoy · Alquileres · Depósito · Viaje · Más. La Auditoría, las copias y los ajustes pasan a **Más**.
- **Colores con sentido:** azul = botón que hace algo; rojo sólo para lo urgente o peligroso; amarillo hoy, verde en obra, violeta por entregar. Cabecera oscura con línea roja de la marca.
- **Entregar y retirar por pasos** (qué, quién, cuándo). Los faltantes quedan detrás de «¿Falta algo o volvió roto?».
- **Carga tipo catálogo:** «+ Agregar» en cada pieza y − / + para la cantidad; combos con un toque.
- Detalle del alquiler con **editar, más acciones y borrar arriba**; datos como ficha; secciones con ícono y resumen.
- **Ubicación pegando el enlace de Google Maps** que llega por WhatsApp.
- Acciones peligrosas al final y separadas; los botones de confirmar dicen qué hacen («Salir del equipo», «Borrar foto»).
- Franja «Sin conexión · N por enviar» también dentro de cada alquiler; mensajes claros en listas vacías.
- Letra Barlow (cartelería vial) en toda la app, también en las fechas.
- Arreglo: el alta automática como responsable de reparto espera a sincronizar y se reintenta si la app se cierra en ese momento (antes podía no quedar anotado o pisar la lista).
- Servidor: tarea automática de GitHub que lo consulta cada 3 días para que el plan gratuito no se pause.

## 1.2.0 — 21/11/2026

- **Responsable con PIN** (Ajustes → Responsable). Con PIN, importar o restaurar copias, empezar vacío, volver a antes de un cambio, cambiar el código y sacar personas piden la autorización del responsable. Lo controla el servidor: una app vieja o modificada no puede saltearlo.
- Cinco intentos equivocados bloquean el PIN 15 minutos. El trabajo diario no pide PIN.
- La publicación de versiones es automática: GitHub compila el APK y crea el Release después de la aprobación del responsable.

## 1.1.0 — 20/11/2026

- **Copia de seguridad semanal automática** en el servidor (se conservan las últimas 8). Pantalla nueva *Copias y restauración* en Ajustes para restaurar una copia con un toque.
- **Volver a como estaba antes de un cambio** desde la Auditoría, con comparación *Ahora / Quedaría así* antes de confirmar.
- Antes de restaurar se guarda sola una copia del estado actual: restaurar también se puede deshacer. Todo queda en la Auditoría.

## 1.0.3 — 19/11/2026

- **Cambiar código del equipo** (Ajustes): el código anterior deja de funcionar al instante. Los demás teléfonos ven un aviso y vuelven a entrar con el código nuevo sin perder nada. Queda en la Auditoría.
- Los APK ya no se guardan dentro del repositorio: se publican en GitHub Releases.

## 1.0.2 — 19/11/2026

- Papelera roja en cada material del depósito para borrarlo con confirmación: da de baja su stock, lo quita de los combos y queda en la Auditoría. No deja borrar si hay piezas en obra, en una carga por entregar o faltantes sin resolver.

## 1.0.1 — 19/11/2026

- Papelera roja para borrar un alquiler entero de un toque, con confirmación (tarjeta del inicio y detalle). Ahora también se puede borrar aunque tenga fotos.

## 1.0.0 — 17/11/2026

Primera versión de **Chema Andamios**.

- Equipo sincronizado entre teléfonos con código de equipo; ingreso con el nombre de cada persona.
- Funciona sin señal y sincroniza solo; conflictos resueltos en orden y avisados.
- Auditoría completa: persona, fecha, hora y materiales movidos en cada cambio.
- Alquileres (carga, entrega, retiro con faltantes/daños, reingreso, fotos, recordatorios), depósito y viaje.
- Ticket profesional en PDF, WhatsApp, texto, Word o Excel.
- Modos Sol (alto contraste) y Noche; guía de uso por secciones exportable en PDF.
- Exportar/importar todo en JSON; si el teléfono tenía datos de la app anterior (Repartos Chema), se pasan al equipo con un toque.
- Seguridad: acceso sólo por código (hash en el servidor), límites anti-abuso, sin respaldo de Android, sin permisos innecesarios. Ver [SEGURIDAD.md](SEGURIDAD.md).

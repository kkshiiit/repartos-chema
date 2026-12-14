# Política de privacidad de Chema Andamios

Última actualización: 13 de diciembre de 2026.

Chema Andamios es una app para organizar el alquiler de andamios de una empresa: entregas, retiros, depósito, viajes y cobros. Esta política explica qué datos usa la app, para qué y cómo pedir que se borren.

Contacto: [CORREO DE CONTACTO]

## Qué datos se guardan

La app no tiene cuentas con contraseña. Cada teléfono entra a un **equipo** con un código y elige el nombre de la persona.

Se guardan en el servidor del equipo:

- **Nombre de cada persona del equipo**, para registrar quién hizo cada cambio.
- **Datos de trabajo que carga el equipo**: clientes (nombre, teléfono, dirección de la obra), alquileres, materiales, precios y pagos, y el registro de cambios (auditoría).
- **Fotos** que se sacan o eligen para documentar entregas y retiros.
- **Ubicación de una obra**, sólo si alguien toca «Usar mi GPS» parado en la obra o pega un enlace de Google Maps.

Quedan sólo en el teléfono: la ubicación que se usa para ordenar el viaje del día, las preferencias de la app y los recordatorios.

La app **no** recopila correo electrónico, contactos, identificadores del dispositivo, historial de navegación ni datos de uso. No tiene publicidad, analítica ni rastreadores.

## Para qué se usan

Sólo para que la app funcione: que todo el equipo vea los mismos datos, armar tickets, ordenar el viaje y llevar el registro de cambios. Los datos no se venden ni se comparten con terceros para publicidad ni para ningún otro fin.

## Dónde se guardan y quién los ve

- El servidor es **Supabase**, que guarda los datos por cuenta de la app. Toda la comunicación usa conexión cifrada (HTTPS).
- Sólo pueden ver los datos de un equipo los teléfonos que tienen su código. El servidor guarda el código cifrado (hash), nunca el código en sí.
- Las fotos se guardan en un almacenamiento privado del servidor, al que sólo se accede con el código del equipo.
- Se hacen copias de seguridad del equipo (en el servidor y, si el responsable lo activa, una copia semanal cifrada en GitHub que se guarda 90 días).

## Permisos del teléfono

- **Ubicación (sólo mientras se usa la app):** para guardar dónde está una obra y para ordenar el viaje. Es opcional.
- **Cámara y fotos:** para documentar entregas y retiros. Es opcional. La app sólo ve las fotos que se eligen.
- **Avisos:** recordatorios de entregas y retiros, generados en el propio teléfono.

Cada permiso se puede negar o quitar desde los ajustes de Android; la app sigue funcionando sin esas funciones.

## Cuánto tiempo se guardan

Mientras el equipo exista. Las copias de seguridad del servidor se renuevan (se guardan las últimas 8 semanales) y las copias en GitHub se borran a los 90 días.

## Borrar los datos

- **Desde la app:** el responsable del equipo puede sacar personas de la lista o empezar de cero (con su PIN). «Salir del equipo» desvincula ese teléfono, pero no borra datos: siguen en el servidor y en los demás teléfonos. Los datos guardados en un teléfono se borran al desinstalar la app.
- **Borrar todo el equipo:** escribí a [CORREO DE CONTACTO] desde el correo del responsable, con el nombre del equipo. Se borran del servidor los datos, las fotos y las copias del equipo dentro de los 30 días y se confirma por correo.

## Menores

La app es para uso de trabajo y no está dirigida a menores de 18 años.

## Cambios

Si esta política cambia, se actualiza la fecha de arriba y se avisa en las notas de la versión.

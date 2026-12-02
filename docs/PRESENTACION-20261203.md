# Presentacion: integracion del codigo Customer real

## Procedencia y alcance

Rama `demo/presentacion-20261203`, creada desde `origin/develop` 6f6fbef0c33f084b7bc726f70d42d85420e636e9. Conserva la historia remota de KAN-113 (39390444, PR #129) y KAN-112 (91411b79, PR #130). No reemplaza ni aprueba sus PR individuales.

KAN-114 proviene del delta exclusivo `KAN-114-only.patch` del 24 de noviembre, comprobado contra el worktree de integracion del 24; KAN-135 se recupera selectivamente de `booking-kan135-booking-integration-20261125`, contrastado con el original staged. Navegacion propia KAN-96/107/108/110 se recupera mediante whitelist desde `booking-navbar-integration`, excluyendo su merge y backend antiguos. KAN-117/Footer ya existe en develop y no se reimplementa. KAN-134 es una epica. KAN-111/155 y cambios ajenos quedan fuera.

Los doce conflictos KAN-112/KAN-113 se concilian por composicion: informacion mantiene su ViewModel y el catalogo utiliza `usePublicServiceCatalogViewModel`; ambas suites se conservan. Perfil/modelo/locales/exportaciones unen campos; el catalogo pasa a h2 bajo el h1 de informacion. El detalle reutiliza las tarjetas y consulta/revalida solo el servicio elegido. El boton del detalle conserva `serviceId` hacia la ruta real protegida. Los cuatro pasos de reserva comparten un borrador aislado por negocio/usuario. No se copian Rules, Functions ni handlers API antiguos.

## Arranque seguro en Windows

Requiere Node 22 (runtime declarado por Functions), npm, Java 21+ y dependencias instaladas (`npm ci` en raiz y `functions`). La maquina de preparacion utiliza Node 22.16.0. Abrir PowerShell en este worktree. Tres terminales, en este orden:

```powershell
.\scripts\presentation\Start-Presentation.ps1 -Mode emulators
.\scripts\presentation\Start-Presentation.ps1 -Mode seed
.\scripts\presentation\Start-Presentation.ps1 -Mode app
```

Si es necesario seleccionar Node: agregar `-NodeExecutable 'C:\ruta\node.exe'` a cada comando. La inicializacion usa el seed canonico del repositorio y 23 servicios adicionales basados en sus contratos para comprobar paginacion; solo se ejecuta una vez en el directorio privado. No volver a sembrar para reiniciar.

URL: **http://127.0.0.1:5263/barberia-centro**. Cuenta exclusiva del emulador: `cliente@demo.test` / `Emulator-Only-123!`. No son credenciales productivas. Proyecto `demo-booking-system`; Auth 59763, Firestore 58763, Storage 59863, Functions 55363, UI 54963. Todos enlazados a localhost y diferentes de entornos anteriores.

Los datos se exportan al cerrar los emuladores con Ctrl+C y se importan en el proximo arranque desde `%LOCALAPPDATA%/BookingSystemPresentation20261203/export`. No borrar ese directorio ni reutilizar exportaciones de otros emuladores. El marcador impide repetir el seed sobre el progreso de esta presentacion.

`BOOKING_PRESENTATION` se establece solo en el proceso de arranque local. El build normal, Vercel y el resto de modos mantienen su configuracion anterior. El modo local inicializa Admin SDK solo con el proyecto demo y los hosts de emuladores exactos; usa el handler API real y los callables reales. No requiere ni lee una cuenta de servicio productiva. Los errores del servidor no se sustituyen por respuestas fabricadas en esta integracion.

## Recorrido

1. Perfil: identidad, descripcion, horarios partidos del lunes y domingo cerrado, zona del negocio.
2. Catalogo: nueve tarjetas por pagina, avanzar y regresar; detalle mediante click o teclado, Escape y restauracion del foco.
3. Seleccionar el servicio del detalle; al iniciar sesion se conserva la ruta con `serviceId`.
4. Seleccion unica, continuar a disponibilidad real, regresar y cambiar de servicio; las dependencias de la seleccion anterior se limpian.
5. Utilizar el servicio original Corte de cabello para disponibilidad/checkout, porque los servicios adicionales no tienen colaboradores asignados.
6. Repetir en movil/escritorio y ES/EN; abrir/cerrar Drawer, comprobar seccion actual no interactiva, login/logout y Footer.

## Limites y seguridad

El selector avanzado no incorpora una nueva pantalla de seleccion de colaborador: conserva la disponibilidad y checkout existentes de develop. Reservas, correo, reCAPTCHA y servicios externos tienen los limites propios del emulador; no se prometen envios reales. Ningun dato de produccion se utiliza.

El indice `services(status ASC, name ASC)` esta declarado en `firestore.indexes.json`. Los emuladores no certifican que este desplegado en Firebase remoto: requiere confirmacion del administrador antes de presentar con datos remotos. No se despliegan indices, Rules ni Functions.

Develop conserva un fallback cliente heredado en `callFunction`/`clientFunctionsFallback`; estos archivos no se alteran ni se copian de las ramas antiguas. La evidencia del recorrido debe confirmar respuestas de los endpoints reales, no usar ese fallback como prueba de disponibilidad del backend.

La URL de Vercel, si se genera tras el push, solo se considera comprobada al abrirla. No se autoriza probar escrituras en Firebase productivo ni afirmar que exista staging a partir de un build verde.

Las SPEC historicas conservan sus estados y decisiones humanas; esta composicion no convierte una SPEC Draft en aprobada ni vuelve publicables las historias locales por separado. Esta rama conjunta es la excepcion de alcance autorizada para la presentacion, sin tercer PR.

## Evidencias

Inventarios de recuperacion, doce conflictos, logs de controles, seguridad, E2E y comparacion de hashes de los worktrees se guardan en `C:/tmp/booking-presentacion-evidence-20261203`. El informe de revision registra los resultados reales una vez completados; no deben inferirse de ejecuciones antiguas de historias independientes.

## Persistencia comprobada y error de exportacion de Windows

El entorno preparado ya dispone de un snapshot de Auth, Firestore y Storage en `%LOCALAPPDATA%/BookingSystemPresentation20261203/export`. Se verificaron los hashes de sus siete archivos. No se reinicio ni se vacio la base para generarlo. El reinicio importara ese snapshot; no ejecutar seed nuevamente.

En esta maquina Firebase CLI 15.31.0 produjo `EPERM` al renombrar su carpeta temporal de exportacion, tanto a AppData como dentro del repositorio. No se afirma que `--export-on-exit` sea fiable aqui. Si al guardar/cerrar aparece ese error, conservar la ruta temporal que indica y recuperarla con:

```powershell
.\scripts\presentation\Recover-PresentationExport.ps1 -SourceDirectory 'C:\tmp\booking-presentacion-20261203\firebase-export-VALOR_INDICADO_EN_EL_ERROR'
```

Usar la ruta real que indique Firebase, no el ejemplo literal. El script solo acepta un export temporal dentro de este worktree, exige metadata, archiva el snapshot previo sin borrarlo, copia/verifica hashes y mueve el temporal al directorio local ya ignorado por Git. No modifica el emulador ni datos productivos. Si hubo nuevas reservas despues del snapshot, guardar otra exportacion antes de cerrar y aplicar esta recuperacion si hace falta; no reiniciar sobre una copia antigua sin conservar el estado actual.

La importacion de este snapshot esta configurada, pero no se reinicio el entorno interactivo durante esta tarea para probarla, preservando la sesion disponible para el usuario. Los servicios actuales estan activos; no ejecutar un segundo arranque mientras los puertos esten ocupados. Para alternar ES/EN u oscuro sin controles de preferencias en esta pagina, puede usarse la preferencia local del navegador (`booking.language` y `booking.theme`); la evidencia automatizada utiliza esos contratos reales del provider.

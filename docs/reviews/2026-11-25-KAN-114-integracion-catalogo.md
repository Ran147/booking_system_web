# Reporte de auditoria - KAN-114: detalle sobre catalogo actualizado

## Resumen ejecutivo

- Rama: KAN-114-catalog-integration-20261124.
- Base remota: 0ecb7e74b0ec37753555272e6f2ec0bb179ea87d.
- Dependencia explicita: KAN-113 visual-preparation, snapshot aedc1fe8d7d0109cdf5edae474fd7f35a835af5e.
- KAN-114 original: 1931342 mas cambios sin commit recuperados selectivamente; su merge y todos sus archivos se conservan.
- Veredicto: **BLOQUEADO para publicacion**, por gates heredados y dependencia KAN-113 sin integrar. No se identifican bloqueantes propios tras las correcciones y comprobaciones de abajo.

## Verificaciones

| Control | Resultado |
| --- | --- |
| Formato y tipos | Pasan |
| Lint focalizado de funcionalidad y E2E | Pasa |
| Lint global | 7 errores heredados; reproducidos en develop limpio |
| Build | Pasa |
| Suite general inicial, 2 workers | 1012/1012, 151 archivos |
| Suite final, 4 workers | 1014/1014, 151 archivos; repetida tras el ajuste responsive |
| E2E del repositorio en Chromium | 3/3 |
| Navegador adicional contra Firestore real local | 10 comprobaciones; revalidacion, desactivacion, eliminacion, moneda, imagen, teclado, aislamiento |
| Regresion de titulo largo en movil | Corregida y verificada: ancho interno 356/356, antes 2351/356 |
| Firestore y Storage Rules | 91/95 tanto en develop limpio como en candidato; mismos 4 fallos heredados |

## Arquitectura y contratos

El catalogo KAN-113 conserva su consulta, DTO, tarjetas, seccion, ViewModel y paginacion de nueve sin cambios.
BusinessHomePage compone PublicServiceCatalogWithDetails con una clave por slug. KAN-114 posee seleccion,
consulta individual y modal; onServiceClick activa el boton nativo que ya cubre la tarjeta completa.
PublicServiceDetail extiende el resumen sin cambiarlo. Un adaptador independiente proyecta solo campos publicos.
getDocFromServer impide aceptar un servicio cacheado al reabrir; loading/error nunca muestran el detalle anterior.
Las claves de detalle son hermanas de las claves del listado para evitar ciclos de refetch al invalidar el catalogo.
El perfil usa el mismo cache por slug y refetchOnMount false. Las pruebas verifican una sola consulta de perfil y listado.
La seleccion se descarta al cambiar negocio y una respuesta tardia no reabre el modal.

## Accesibilidad y responsive

Se reutilizan Modal, Image, Button y ViewStateSwitch. Un hook de KAN-114 enfoca el cierre, contiene Tab/Shift+Tab y
restaura el disparador; el bloqueo de scroll sigue siendo responsabilidad del Modal comun. Escape y boton funcionan.
El contenido tiene scroll vertical limitado al viewport y el titulo permite palabras largas sin desplazamiento horizontal.
Se conservan medios y descripcion opcionales, moneda segura sin CRC predeterminado, duracion y textos ES/EN.

## Hallazgos corregidos

1. Riesgo de reemplazar el ViewModel/catalogo nuevo al copiar la pagina antigua: se separo la composicion y el propietario del detalle.
2. Datos de detalle cacheados visibles mientras se revalidaba: se ocultan hasta completar la lectura del servidor.
3. Invalidar un prefijo comun podria reconsultar el detalle no disponible: claves independientes, con prueba contra bucles.
4. Foco fuera del dialogo y falta de restauracion del componente comun: comportamiento acotado a KAN-114, sin editar componentes ajenos.
5. Titulo valido de 240 caracteres desbordaba el modal movil: se ajustaron clases del consumidor y se repitio Chromium.

## Bloqueantes externos reproducidos

Lint: validateSignUpLink.test.ts (1), PasswordInput.tsx (2), BusinessProfileForm.tsx (3), ServiceDiscountsPage.test.tsx (1).
Rules: KAN-33 permite crear servicio en negocio pending; KAN-40 permite escribir suscripcion desde cliente;
KAN-25 permite leer/tomar slug; US-33 permite crear perfil desde cliente. Ningun archivo Rules fue modificado.
El harness inicial usaba un projectId diferente al literal de los tests y produjo 4 falsos fallos Storage; se repitio
con el projectId canonico y puertos exclusivos (58080/59199), sin cambiar pruebas ni reglas.
No se confirma configuracion Vercel ni cuentas historicas. No se realizan operaciones productivas.

## Independencia de la futura PR

El indice de la rama de preparacion contiene exclusivamente el snapshot de la dependencia KAN-113, no un commit.
La implementacion KAN-114 se exporta por separado contra ese snapshot, incluyendo nuevos archivos mediante indice temporal.
No publicar la rama completa ni convertir el indice de dependencia en un commit para eludir gates.
Tras integrar KAN-113, aplicar solo KAN-114-only.patch sobre una rama basada en develop y conciliar las extensiones
de claves, barrels, pagina e i18n. Si la base integrada difiere del snapshot, revisar cada hunk y repetir verificaciones.
Los commits historicos originales permanecen en sus ramas; los manifiestos registran origen y hashes.

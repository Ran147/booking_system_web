# KAN-114 - Integracion definitiva sobre el catalogo KAN-113

Base: develop 0ecb7e74; dependencia: estado sin commit de KAN-113 visual-preparation.
Original KAN-114: 1931342 y cambios locales de booking-kan111-155-audit-20261107, conservados.
Criterios canonicos: AC-KAN-114-01 a AC-KAN-114-05 de business-home/specs/SPEC.md.

## Contrato y alcance

- AC-KAN-114-01: toda la tarjeta nativa del catalogo abre el modal real con nombre, imagen y descripcion opcionales, precio y duracion.
- AC-KAN-114-02: leer del servidor al abrir/reabrir; no mostrar datos cacheados mientras se revalida. Desactivado, eliminado o lectura denegada producen estado no disponible y refrescan solo paginas del catalogo.
- AC-KAN-114-03: error de red mantiene el modal con reintento.
- AC-KAN-114-04: minutos/horas y moneda configurada se traducen ES/EN; moneda ausente o invalida muestra precio no disponible.
- AC-KAN-114-05: omitir medios y descripcion ausentes sin placeholders inventados.
- Scope: seleccion asociada a slug y businessId; cerrar y limpiar al cambiar negocio, sin reapertura de seleccion antigua.
- Accesibilidad: reutilizar Modal comun; foco inicial, Tab/Shift+Tab contenido, restauracion al cerrar, Escape y boton; scroll interno en pantallas pequenas.
- No modificar consulta, DTO, tarjetas, paginacion de nueve ni ViewModel del catalogo KAN-113.
- No agregar Navbar, KAN-112, reservas, disponibilidad ni selector KAN-135.

## Separacion Git

El indice de esta rama aislada representa solamente la dependencia KAN-113.
dependency-tree.txt y KAN-113-dependency.patch permiten auditar esa base sin un commit ficticio.
Los cambios KAN-114 se exportan contra ese tree, nunca contra develop incluyendo la dependencia.
No publicar hasta integrar KAN-113 y resolver gates globales. No completar merges originales.

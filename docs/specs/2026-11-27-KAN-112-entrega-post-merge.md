# KAN-112 - Entrega sobre develop con KAN-107 y KAN-199

Base: `59ebc7b4f335227f2fd5c24de1d1654a05728570`.
Origen: candidato local `KAN-112-final-preparation-20261125`, 36 archivos; no se modifica.

## Alcance y precedencia

Se recupera la implementacion existente de informacion y horarios, sin desarrollar
otra historia ni cambiar sus clases o diseno aprobado. La SPEC canonica de
business-home contiene AC-KAN-112-01 a 10 antes de esta preparacion; los documentos
tecnicos de noviembre 15, 22 y 25 son antecedentes historicos. Este documento
actualiza su base y la composicion, no sus criterios.

## Composicion actual

KAN-107 esta fusionada: se conserva CustomerNavbar, Footer, ViewStateSwitch,
loading/error/reintento y el aviso central. El Outlet recibe el perfil ya cargado
y marca la identidad y el aviso como propiedad del Layout. La pagina mantiene sus
dos columnas de informacion/horarios, con un titulo de informacion en la tarjeta;
el nombre y logo aparecen una sola vez en el Navbar. No se copia KAN-107.
La normalizacion del slug conserva ruta anidada, query y hash. Solo se consulta
el perfil publico mediante la query existente, sin otra lectura ni escritura.

## Contrato y seguridad

KAN-64 ya proporciona businessHours y timeZone. Se conservan horarios partidos,
dias cerrados, validacion y ausencia segura de datos. Los HH:mm son del negocio,
no se convierten a la zona del dispositivo. El adaptador excluye campos privados.
No se cambian Firestore/Storage Rules, backend ni permisos KAN-199/KAN-77.
El riesgo heredado de creacion de negocios/slugs permanece fuera de alcance.
Catalogo, detalles, autenticacion y seleccion de servicios no se incorporan.

## Compatibilidad de textos existentes

AC-KAN-112-02/10 usan el estado no-encontrado existente de KAN-107, cuya clave es
customer:layout.businessNotFound, en lugar de common:errors.notFound indicada en
la SPEC. AC-KAN-112-06 utiliza el aviso equivalente central
customer:layout.business.unavailable. Se documentan esas diferencias de clave;
no se declara coincidencia literal ni se modifica el comportamiento aprobado del
Layout. La revision humana de la entrega debe ratificar esta composicion.

## SPEC-first y publicacion

La SPEC funcional ya existe en develop y el usuario autorizo recuperar la
implementacion existente. Se preparara primero un commit documental y despues
el de implementacion solo si pasan los controles obligatorios. git-workflow no
exige un PR documental separado; backlog-to-spec reserva la aprobacion de la
SPEC al equipo durante code review. No se inventa una aprobacion nueva.
No push, PR ni despliegue en esta fase. Cualquier fallo de controles queda
registrado, sin aumentar timeouts, excluir pruebas ni forzar commits.

## Correccion de normalizacion durante auto-review (2026-11-28)

El pathname conserva los escapes de URL aunque useParams entrega el slug
decodificado. Sustituir el texto decodificado podia dejar el mismo pathname y
repetir la navegacion. Se normaliza el primer segmento conservando query, hash
y subrutas. La regresion cubre el slug literal y su forma codificada sin
consultas adicionales. No cambia la apariencia ni las rutas disponibles.

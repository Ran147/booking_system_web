# KAN-113 - Entrega autorizada con fallo compartido de Functions

Fecha: 2026-11-30. Rama: KAN-113-delivery-post-merge-20261129.

## Autorizacion y alcance

El usuario comunica en esta sesion la autorizacion del lider del equipo para continuar la entrega pese al timeout compartido de Functions, siempre que quede documentado. Esta es la fuente de la autorizacion; no se afirma una aprobacion independiente recibida por GitHub ni una aprobacion de la SPEC.

La excepcion se limita al fallo intermitente conocido de AC-KAN-59-07 (y a la evidencia historica separada de AC-KAN-144-07). No convierte Functions en PASS, no permite fallos funcionales nuevos, no modifica AGENTS.md ni ninguna skill y no autoriza push, PR, despliegues o produccion.

Git-workflow seccion 3 exige antes del commit/PR cuatro controles con cero errores: format:check, lint, typecheck y test:run. Functions no figura en esa lista. Rules y E2E tambien se verifican conforme a AGENTS.md y al alcance de esta entrega. La excepcion no elimina ninguno de los cuatro controles ni permite --no-verify o modificar hooks.

## Evidencia real y evidencia aportada

En la ejecucion anterior del candidato sobre b09939f: Functions 250/251; timeout 5000 ms en functions/src/services/tests/deleteService.test.ts:400, AC-KAN-59-07. El test espera Promise.allSettled de dos eliminaciones concurrentes del mismo servicio. Backend y configuracion identicos a esa base. Logs: C:/tmp/booking-kan113-delivery-evidence-20261129-b09939f/functions.log.

La comparacion anterior con b09939f limpio tambien obtuvo 250/251, pero fallo AC-KAN-144-07; AC-KAN-59-07 paso en 3427 ms. No se afirma que esa ejecucion reprodujera el mismo caso. Log: baseline-functions.log del mismo directorio.

Investigacion adicional comunicada por el usuario: eliminacion manual de servicio inactivo sin reservas PASS; rechazo de eliminacion con reservas confirmadas PASS; AC-KAN-59-07 aislado PASS 3990 ms y FAIL por timeout 5785 ms frente al limite de 5000 ms; advertencias Transaction lock timeout del emulador. Estos resultados se registran como evidencia aportada, no como pruebas repetidas por el agente en esta fase. La correccion corresponde a KAN-59 y la inestabilidad conocida de reservas a KAN-144, fuera del catalogo.

No se modifican ni excluyen sus tests, no se aumentan timeouts y no se repiten suites buscando una ejecucion favorable. Un nuevo fallo diferente debe analizarse antes de considerarlo cubierto por esta excepcion.

## Estado inicial y secuencia segura

HEAD inicial f50abd587e0879fffa06aaa6f929902b874e31d9; commit documental previo 7ae6468727d0f0b43ecfcc09cfe57098c15eec8f. Merge pendiente b09939f7208dd10722e090b4a5bc37d5346db7fb, sin conflictos. Se respalda indice, MERGE_HEAD, patches staged/unstaged y cambios documentales antes de completarlo. Las cuatro verificaciones obligatorias ya pasaron sobre ese mismo arbol funcional; antes de completar ese merge solo se agrega documentacion y se verifica formato. Despues se integra origin/develop actual y se repiten los cuatro controles y las pruebas relevantes.

## SPEC e historias independientes

La SPEC canonica src/modules/customer/features/business-home/specs/SPEC.md sigue Draft. Su ratificacion, especialmente AS-1 (moneda opcional) y AS-3 (nueve por pagina, anterior/siguiente frente a la antigua suposicion load more), requiere revision humana; esta autorizacion sobre Functions no la aprueba automaticamente. No hay una decision BLOCKED implementada.

KAN-112 permanece fuera: tras su merge, componer informacion y catalogo, conciliar el hook/modelo privado homonimo y consumir el perfil compartido. KAN-114 permanece fuera: conservar onServiceClick(serviceId), headingLevel y DTO; conciliar solo sus locales al preparar su PR posterior. No agregar modal, disponibilidad o seleccion avanzada a KAN-113.

## Validacion final

Pendiente de ejecutar sobre el ultimo develop integrado. El informe final distinguira controles obligatorios, pruebas adicionales, fallos reconocidos por excepcion, defectos propios y observaciones documentales. El indice services(status ASC, name ASC) no se despliega; coordinar su publicacion y esperar READY en el entorno autorizado.

## Checkpoint de reanudacion: 30cfe957

La ejecucion de la madrugada se interrumpio sin resultado final de test:run; no se contabiliza como PASS ni FAIL. Tras reanudar, se ejecuto completa una sola vez y paso 1231/1231 en 170 archivos, manteniendo dos trabajadores y limites originales. Formato, lint, typecheck, build y 105 focalizadas ya tenian resultados aprobados sobre el mismo arbol funcional. Los cuatro controles de git-workflow quedan satisfechos para cerrar este merge; despues se integrara el avance remoto 485029a4 y se repetiran los controles sobre esa base. Las pruebas adicionales de seguridad/navegador se ejecutaran sobre la base final, no se atribuyen a este checkpoint.

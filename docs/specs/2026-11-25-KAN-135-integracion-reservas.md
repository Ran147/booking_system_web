# KAN-135 - Recuperacion y conexion al flujo real
Base develop 0ecb7e74. Fuente: 166d6ca + cambios propios staged, sin tocar el merge original 394b91e.
AC-KAN-135-01/03/04/05/06/07/08: recuperar seleccion unica, preseleccion, estados, validacion y paginacion.
AC-KAN-135-09/10/11/12: borrador React limitado a negocio/usuario dentro del guard Customer; limpieza al cambiar sesion.
La ruta /:businessSlug/book se conserva. serviceId en query preselecciona; /book/:serviceId sigue siendo disponibilidad.
Al volver se preserva seleccion. Fecha y colaborador solo se retienen si corresponden al mismo servicio y borrador.
Slots y startsAt nunca se copian del estado de retorno. Cambiar de servicio invalida toda continuacion previa.
Revalidar negocio y servicio desde servidor antes de navegar. Ignorar resultados tras desmontar/cambiar scope.
Sustituir el selector minimo, no crear otro. Extender fetchBookableCatalog para cursores y reutilizar su schema para validacion.
No copiar KAN-113/114: solo contrato publico opcional currency y cache compartido del perfil, compatibles con esas historias.
AC-KAN-135-13 queda parcialmente dependiente de KAN-136/137/138: callback de handoff preparado, sin ruta ficticia ni selector de colaboradores.
Se mantiene el destino disponibilidad actual y se respeta collaboratorId ya valido al volver al mismo servicio.

# Reporte de auditoria - KAN-135: integracion real de reservaciones

## Resumen ejecutivo

- Rama: KAN-135-booking-integration-20261125, basada en origin/develop 0ecb7e74b0ec37753555272e6f2ec0bb179ea87d.
- Veredicto: BLOQUEADO PARA PUBLICACION por controles globales heredados. La implementacion propia pasa sus verificaciones focalizadas.
- Recuperacion selectiva del worktree original (HEAD 166d6ca), sin completar su merge 394b91e ni trasladar el catalogo o detalle de KAN-113/114.
- El selector avanzado sustituye al minimo de PR #88 en la misma ruta. Se conservan disponibilidad y checkout de PR #87/88/89.

## Verificaciones automatizadas

| Verificacion | Resultado |
| --- | --- |
| Format global | Pasa |
| Lint focalizado, incluido E2E | Pasa |
| Typecheck | Pasa |
| Build | Pasa |
| Suite general, cuatro workers | 1023 pruebas pasan, 151 archivos |
| Rules en emuladores aislados | 91 pasan y 4 fallan; mismos resultados en develop limpio |
| Lint global | 7 errores import-x/order; reproducidos en develop limpio |
| Chromium E2E | 3 pasan: seleccion y regreso, URL invalida y checkout con disponibilidad real |

Los tokens de Auth proceden exclusivamente del emulador y son precondicion de E2E. No se acredita el formulario de login ni CAPTCHA. Disponibilidad responde desde la Function real del candidato, sin mock de respuesta. No se confirma una reserva ni se realizan operaciones productivas.

## Cumplimiento y alcance

- View/ViewModel, modelos documentados, componentes comunes, traducciones ES/EN y tokens semanticos. La recuperacion introdujo inicialmente mojibake en el JSON espanol; se corrigio restaurando todas las secciones ajenas desde HEAD y reparando solo serviceSelection. Se repitieron suite, navegador y build.
- Una consulta paginada de catalogo por negocio; consulta individual solo para preseleccion fuera de pagina y revalidacion antes de continuar. Perfil publico reutilizado mediante la misma cache, sin refetch al montar el selector.
- Servicios activos, precio opcional sin asumir CRC, orden por nombre, paginacion con cursor e indice status/name.
- Estado limitado al flujo de reservacion, aislado por negocio, estado del negocio, cliente y sesion. Se conserva el guard Customer y su compatibilidad heredada; pruebas de acceso originales preservadas.
- Revalidacion de negocio y servicio desde servidor, control de llamadas concurrentes y descarte de respuestas posteriores al desmontaje/cambio de sesion.
- Regreso conserva servicio y cursor; solo preserva fecha/colaborador al mantener el mismo servicio validado. Cambiar de servicio invalida el progreso dependiente, incluso al volver a elegir el anterior. Nunca se conserva un slot.
- Cambios compartidos limitados: moneda opcional del perfil, opcion de reutilizacion de consulta, children opcional de RequireRole y cursor inicial opcional del hook existente. No se copian implementaciones KAN-113/114 ni se modifican Rules, funciones o seguridad de otras historias.

## Hallazgos y dependencias

1. Lint heredado: functions/src/billing/tests/validateSignUpLink.test.ts (1), src/components/common/password-input/PasswordInput.tsx (2), src/modules/business/features/business-profile/components/BusinessProfileForm.tsx (3), src/modules/business/features/services/tests/ServiceDiscountsPage.test.tsx (1). Todos corresponden al orden de imports. No se corrigen archivos ajenos.
2. Rules heredadas: creacion de servicio con negocio pendiente (KAN-33), escritura cliente de suscripcion (KAN-40), lectura/toma de slug (KAN-25) y creacion de perfil de usuario (US-33). No se debilitan reglas ni pruebas.
3. AC13513 sigue parcialmente pendiente de la seleccion de colaboradores KAN-136/137/138. Se utiliza la ruta real actual de disponibilidad, sin inventar otra pantalla. Los parametros conservados son pistas que el backend vuelve a validar.
4. KAN-113/114 no son requisito de ejecucion del selector. Su integracion futura debe reconciliar el contrato publico opcional de moneda y enlazar al contrato actual /:businessSlug/book?serviceId=...; no copiar catalogos al PR de KAN-135.
5. Vercel remoto/staging y credenciales no confirmados. La ejecucion local usa Auth, Firestore y Functions reales del candidato en un proyecto demo aislado. No acredita despliegue ni configuracion productiva.
6. Observacion de tamano: 52 archivos, aproximadamente 2549 inserciones y 261 eliminaciones, incluidas pruebas recuperadas y cobertura adicional. Supera la referencia de 2000 lineas; justificar en la futura descripcion y revisar por bloques de API, flujo y pruebas. No representa una mezcla de historias. El parche exclusivo aplica sobre la base limpia mediante un indice temporal; el indice real permanece vacio.
7. No se crean commits mientras los controles globales obligatorios fallen. El diff recuperado incluye pruebas extensas y debe revisarse por alcance y tamano al preparar su PR; no incluye commits ajenos del merge antiguo.

## Evidencias y ejecucion

Evidencias locales: C:/tmp/booking-kan135-integration-evidence-20261125. El frontend carga directamente el worktree real del candidato. La configuracion externa solo adapta puertos de emuladores; no sustituye componentes ni consultas. Datos aislados validados contra modelos reales, sin seeds destructivos. La comparacion SHA-256 de 29 worktrees preexistentes no detecto cambios en archivos, HEAD, indices, diffs ni MERGE_HEAD.

URL: http://127.0.0.1:5185/prueba-servicios/book (26 servicios, paginas de 20 y 6). La ruta exige sesion Customer. Cuenta exclusiva del emulador: customer-135@example.test; clave Emulator-Only-135!.

Reinicio: ejecutar start-emulators.ps1 y start-kan135.ps1 desde el directorio de evidencias, en terminales separadas. prepare-data.ps1 solo es necesario si se pierde la importacion local; no debe ejecutarse contra otros proyectos.
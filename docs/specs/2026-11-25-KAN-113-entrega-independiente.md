# KAN-113 - Entrega independiente

Base origin/develop 0ecb7e74. Recuperacion selectiva de 0b169ec, 465861d, 439238f
y trabajo visual aprobado, sin copiar el merge pendiente. Los checkpoints anteriores
son procedencia historica; PR #87/88/89 ya estan integrados.
Conservar AC-KAN-113-01 a 05, tarjetas y nueve documentos por pagina, cursores,
orden por nombre, active, ES/EN, moneda opcional sin default, error/vacio/reintento.
Corregir descarte individual de DTO invalido sin perder el cursor del ultimo
documento examinado. Una pagina completamente descartada conserva siguiente/anterior.
El conteo es de documentos activos de Firestore, no una estimacion del numero de DTO validos.
No escanear toda la coleccion para rellenar paginas o contar DTO validos.
No copiar informacion/horarios, Navbar, modal, seleccion ni seguridad de otras historias.
KAN-114 consume PublicServiceCatalogSection.onServiceClick; sin propietario real
las tarjetas no muestran botones muertos. Conservar clases de hover y teclado del
contrato conectado. No introducir dependencias circulares. Moneda procede solo del perfil.
Compartir cache de perfil existente sin refetch adicional al montar catalogo.
Agregar solo indice COLLECTION services(status ASC,name ASC); despliegue pendiente.
No commits si fallan gates. No push ni PR, seeds o produccion.

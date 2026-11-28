# Planificación de instalación

Estado: primer servicio puro de la etapa 3. No instala archivos ni conecta el wizard con adaptadores reales. Manifiesto persistente, validación de destinos y aplicación siguen pendientes.

## Instrucciones compartidas

`planSharedInstructions` recibe ruta identificativa, contenido actual (o `null` si no existe), cuerpo deseado (o `null` para retirar el bloque), checksum previamente registrado del bloque y consentimiento opcional ligado a la ruta y al checksum del archivo completo.

Devuelve `write`, `unchanged` o `conflict`; nunca escribe. Un plan `write` incluye contenido completo, nuevo checksum del bloque y checksum esperado del archivo anterior. El futuro aplicador debe validar rutas, symlinks y revalidar el archivo antes de escribir; este servicio no es un sandbox ni prueba que el usuario haya otorgado consentimiento.

- Se usa un solo bloque `<!-- koard-kit:begin -->` / `<!-- koard-kit:end -->` por archivo; el contenido de herramientas múltiples deberá agregarse antes de llamar al servicio.
- Un bloque nuevo se antepone para preservar literalmente el texto existente, incluso sin salto de línea final. Los delimitadores y su salto final pertenecen al bloque.
- Solo se actualizan o retiran bloques cuyo checksum SHA-256 coincide con el ownership registrado. No se adoptan bloques ajenos por coincidencia de contenido.
- Cada cambio exige consentimiento para esa ruta y snapshot. Una operación sin cambios no vuelve a pedirlo. Rechazar el consentimiento nunca produce contenido candidato de escritura.
- Marcadores duplicados, incompletos o anidados, cuerpos vacíos y cuerpos con marcadores reservados generan conflicto. Un bloque modificado o eliminado manualmente también genera conflicto.
- El texto exterior se conserva exactamente. Bloques nuevos usan LF; se reconocen bloques CRLF y su reemplazo normaliza únicamente el bloque administrado. Retirarlo no elimina el archivo, aunque quede vacío.

Las pruebas unitarias operan sobre strings en memoria; no leen ni escriben configuraciones reales. La CLI conserva sus limitaciones actuales de instalación, update y uninstall.

# Planificación de instalación

Estado: contratos en memoria y planificación de solo lectura de la etapa 3. No instalan archivos ni conectan el wizard con adaptadores reales. Persistencia y aplicación siguen pendientes.

## Manifiesto y selección explícita

`parseManifest(json, context)` valida el esquema 1 y devuelve un manifiesto ordenado. El contexto aporta alcance y raíces absolutas confiables, que deben coincidir exactamente con el documento; nunca se eligen destinos desde un manifiesto sin contrastarlos. Se registran versiones CLI/Core, herramientas, archivos (`root`, `path`, `tools`, `ownership`, `checksum`), directorios creados y estado `recovery` (`clean` o `pending`). El checksum de ownership `block` corresponde únicamente al bloque; el de `file`, al archivo completo.

Se rechazan campos desconocidos, esquemas no soportados, ownership inválido, checksums que no sean SHA-256 hexadecimal, rutas relativas inseguras y colisiones de archivos/directorios. Las colisiones se comparan conservadoramente sin distinguir mayúsculas y normalizando Unicode NFC, incluso entre raíces diferentes. Esta validación es léxica: todavía no resuelve symlinks ni certifica soporte de todas las plataformas.

`manifestLocation` requiere raíz explícita según el alcance: `<proyecto>/.koard-kit/manifest.json` o `<home>/.koard-kit/manifest.json`. No consulta el home real ni busca proyectos. `selectInstallationTools` exige alcance coincidente y selección no vacía de herramientas instaladas, sin duplicados; rechaza operaciones nuevas cuando hay recuperación pendiente. Aceptar un manifiesto pendiente permite inspeccionarlo, no recuperar ni aplicar cambios automáticamente.

No hay migración de esquemas ni persistencia aún. Estos contratos no prueban procedencia del manifiesto ni autorizan escrituras; la futura carga/aplicación debe preservar sus controles de filesystem y comprobar el snapshot justo antes de modificar archivos.

## Plan de destinos sin escrituras

`createInstallationPlan` recibe contexto de raíces, herramientas seleccionadas, intención (`setup`, `update`, `uninstall`), JSON del manifiesto anterior o `null`, archivos deseados y consentimientos por destino. Reutiliza el parser del manifiesto para validar propuestas y detectar colisiones con archivos retenidos, incluso de herramientas no seleccionadas. `update`/`uninstall` requieren manifiesto y selección explícita; `uninstall` no acepta archivos deseados.

Devuelve operaciones ordenadas (`create`, `replace`, `remove`, `unchanged`) o conflictos. Si hay un conflicto, la lista de operaciones queda vacía: no se ofrece aplicar un subconjunto silenciosamente. Los archivos ajenos no se adoptan aunque coincidan sus bytes. Un archivo administrado modificado o eliminado manualmente genera conflicto. No se altera contenido con propietarios fuera de la selección; los archivos compartidos que aún tienen otros propietarios se conservan.

La lectura inspecciona los segmentos desde la raíz del filesystem y rechaza symlinks, aliases de mayúsculas/Unicode, padres que no sean directorios, archivos con hardlinks y contenido no UTF-8. Las raíces deben existir y ser rutas normalizadas sin symlinks. La apertura usa `O_NOFOLLOW` y contrasta el descriptor leído; no se escriben archivos, directorios ni manifiestos. Las pruebas usan raíces temporales canónicas, nunca configuraciones reales.

`revalidatePlan` vuelve a leer destinos y contrasta sus checksums con los snapshots del plan; rechaza planes conflictivos. No bloquea el filesystem: no elimina carreras con procesos concurrentes ni autoriza una escritura posterior. La futura aplicación debe controlar nuevamente destinos, identidad/permisos, cambios concurrentes y recuperación. Tampoco se implementan aún limpieza de directorios, actualización del ownership en disco ni una transacción de instalación.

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

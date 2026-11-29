# Planificación de instalación

Estado: planificación, instalación inicial, actualización y desinstalación OpenCode por proyecto con confirmación. Global desde CLI y recuperación automática tras reiniciar siguen pendientes.

## Manifiesto y selección explícita

`parseManifest(json, context)` valida el esquema 1 y devuelve un manifiesto ordenado. El contexto aporta alcance y raíces absolutas confiables, que deben coincidir exactamente con el documento; nunca se eligen destinos desde un manifiesto sin contrastarlos. Se registran versiones CLI/Core, herramientas, archivos (`root`, `path`, `tools`, `ownership`, `checksum`), directorios creados y estado `recovery` (`clean` o `pending`). El checksum de ownership `block` corresponde únicamente al bloque; el de `file`, al archivo completo.

Se rechazan campos desconocidos, esquemas no soportados, ownership inválido, checksums que no sean SHA-256 hexadecimal, rutas relativas inseguras y colisiones de archivos/directorios. Las colisiones se comparan conservadoramente sin distinguir mayúsculas y normalizando Unicode NFC, incluso entre raíces diferentes. Esta validación es léxica: todavía no resuelve symlinks ni certifica soporte de todas las plataformas.

`manifestLocation` requiere raíz explícita según el alcance: `<proyecto>/.koard-kit/manifest.json` o `<home>/.koard-kit/manifest.json`. No consulta el home real ni busca proyectos. `selectInstallationTools` exige alcance coincidente y selección no vacía de herramientas instaladas, sin duplicados; rechaza operaciones nuevas cuando hay recuperación pendiente. Aceptar un manifiesto pendiente permite inspeccionarlo, no recuperar ni aplicar cambios automáticamente.

No hay migración de esquemas. Estos contratos no prueban procedencia del manifiesto ni autorizan escrituras; el servicio inicial carga y persiste con controles físicos y revalidación. No usar el parser como autorización para escribir.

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

Las pruebas unitarias operan sobre strings en memoria; no leen ni escriben configuraciones reales. Las pruebas de integración usan destinos temporales.

## Servicio inicial OpenCode

`prepareOpenCodeInstallation({ core, scope, root, version, globalDirectory? })` recibe Core suministrado y una raíz existente explícita: proyecto para `project`, home para `global`. Proyecto usa `.opencode`; global exige un subdirectorio relativo seguro como `.config/opencode`. Destinos globales fuera del home suministrado no están implementados. No consulta HOME, XDG, credenciales ni descubre un catálogo.

La preparación no escribe: devuelve `plan`, archivos generados, advertencias y `apply({ signal?, onProgress? })`. El plan público es una copia; modificarlo no cambia las operaciones retenidas. Los conflictos bloquean toda aplicación. `onProgress(path)` informa cada destino publicado; un error del observador también activa rollback. `AbortSignal` se comprueba antes de mutar y entre operaciones.

Solo crea una instalación nueva o reconoce una repetición idéntica. Una instalación distinta, cambios de versión o de catálogo requieren update y se rechazan; no reemplaza, elimina ni adopta archivos preexistentes. No modifica `AGENTS.md`, configuración nativa ni bloques compartidos. La CLI conecta este servicio únicamente para OpenCode por proyecto (D23); falta certificación nativa.

## Uso de setup desde la CLI

Después de compilar con `npm run build`, ejecutar `node /ruta/al/paquete/dist/cli.js setup` desde el directorio de proyecto elegido, en una terminal interactiva. Seleccionar solamente OpenCode y alcance Project. Global, otras herramientas y selecciones mixtas se rechazan completas sin escribir. No hay modo no interactivo de instalación.

El plan muestra raíz, versión, componentes, operaciones y rutas de manifiesto/journal, junto con advertencias de compatibilidad no verificada. Los conflictos bloquean antes de confirmar. La confirmación predeterminada es No: rechazarla o cancelarla devuelve 130 sin escribir; un error devuelve 1; instalación o repetición idéntica devuelve 0.

El destino es el directorio actual explícito, no una raíz Git inferida. Se instalan nueve archivos bajo `.opencode/` y el manifiesto `.koard-kit/manifest.json`; las reglas se incorporan a los agentes y el harness se distribuye como skill. El servicio revalida el estado después de confirmar. No se modifica configuración ajena ni se elige agente predeterminado, modelo o credenciales.

Una interrupción abrupta durante aplicación puede dejar recuperación pendiente; no hay recuperación automática tras reiniciar y no se debe borrar el journal para forzar otra instalación. La cancelación sin escrituras se garantiza antes de aplicar, no ante la terminación forzada del proceso.

Antes de crear destinos, reserva exclusivamente `.koard-kit/pending.json`, con identificador de transacción y destinos/checksums. Su existencia, incluso si está incompleto, bloquea nuevas aplicaciones; no se borra por antigüedad. El manifiesto y journal usan una lectura de control separada con los mismos controles físicos del snapshot, sin permitir `.koard-kit` en outputs administrados.

Cada archivo se escribe y sincroniza en un temporal vecino, y se publica mediante enlace exclusivo, sin sobrescribir un destino que aparezca después del plan. Directorios nuevos usan modo 0700 y archivos 0600, sujetos al sistema. Se revalidan contenido e identidad de los archivos nuevos antes del manifiesto final; este registra versiones, checksums y directorios creados del proveedor. El directorio de control pertenece al servicio y no se registra como directorio administrado del proveedor.

Ante error/cancelación, se retiran solo creaciones cuya identidad y contenido siguen verificables y directorios propios vacíos. Si todo se revierte, se elimina la reserva; puede quedar el directorio de control vacío. Si hay cambios externos, rollback incompleto o caída abrupta, conserva evidencia y bloquea con recuperación pendiente. Tras publicar el manifiesto, un fallo de limpieza también mantiene el bloqueo: no revierte una instalación ya comprometida. No hay comando de recuperación automática; no borrar manualmente el journal para saltarse el bloqueo sin inspección.

Límites: exclusión cooperativa entre instancias del kit, no sandbox ante reemplazos hostiles de ancestros. No hay atomicidad multiarchivo ni garantía de recuperación ante pérdida de energía. La publicación requiere enlaces duros locales y `O_NOFOLLOW`; plataformas sin este flag se rechazan. No se certifican filesystems de red ni Windows/Linux. Ver [flags y enlaces de Node 24](https://nodejs.org/docs/latest-v24.x/api/fs.html). Tests aislados en macOS no prueban descubrimiento ni enforcement OpenCode.

## Uninstall OpenCode por proyecto

Ejecutar `node /ruta/al/paquete/dist/cli.js uninstall` desde el proyecto en una terminal interactiva. Seleccionar exclusivamente OpenCode y Project; no se infiere la selección del manifiesto. La vista previa enumera los archivos y el manifiesto que se retirarán. La confirmación predeterminada es No. Cancelación/rechazo devuelve 130; éxito 0; conflicto o fallo 1. Sin manifiesto se informa error; no se adivinan archivos para eliminar.

`prepareOpenCodeUninstallation({ root, scope, tools })` reutiliza el parser, planificador y snapshots. Solo acepta un manifiesto completo de OpenCode por proyecto, ownership de archivo y destinos `koard-*` bajo `.opencode/agents/` o `.opencode/skills/`. No soporta bloques compartidos ni manifiestos de varias herramientas. Un archivo faltante, modificado, enlazado o una ruta insegura bloquea el plan entero.

Antes de borrar se reserva `.koard-kit/pending.json` de forma exclusiva y se sincronizan copias de contenido, permisos y manifiesto para recuperación. Se revalidan manifiesto, journal, checksums e identidad entre operaciones. El manifiesto se retira al final; ante fallo previo se restauran archivos retirados mediante creación exclusiva, nunca sobrescribiendo contenido que haya aparecido. Si no puede restaurar o limpiar con seguridad, queda recuperación pendiente y se bloquean nuevas operaciones. El journal puede contener los prompts instalados: mantener sus permisos restrictivos y no compartirlo sin revisión.

Se conservan todos los directorios, incluso vacíos, y archivos ajenos. No hay borrado recursivo, opción force ni limpieza automática de evidencia. Los límites de concurrencia y pérdida de energía del servicio inicial también aplican aquí: no es una transacción atómica ni protege contra reemplazos hostiles entre comprobación y syscall. La recuperación tras reiniciar sigue siendo manual.

## Update OpenCode por proyecto

Ejecutar `node /ruta/al/paquete/dist/cli.js update` desde el proyecto, en terminal interactiva. Elegir OpenCode y Project explícitamente; global y selecciones mixtas se rechazan. El plan muestra versiones anterior/empaquetada, creaciones, reemplazos, eliminaciones de obsoletos y archivos sin cambios. Confirmación predeterminada No; rechazo/cancelación devuelve 130, éxito o repetición idéntica 0, error/conflicto 1. Se informa la compatibilidad nativa todavía no verificada.

`prepareOpenCodeUpdate({ root, scope, tools, version, core })` usa el renderizador, parser, guard de ownership compartido con uninstall, planificador y snapshots existentes. La CLI suministra exclusivamente su catálogo y versión empaquetados: no descarga, compara con un registro remoto ni actualiza el ejecutable. Si se ejecuta un paquete anterior, el plan apunta a ese catálogo y muestra esa versión; no existe política de actualización remota implícita.

Requiere manifiesto previo exclusivo OpenCode, sin recuperación pendiente. Archivos ajenos, modificados, faltantes o destinos inseguros bloquean toda aplicación. La repetición idéntica revalida sin escribir. Una actualización guarda contenido, permisos y manifiesto originales en un journal exclusivo sincronizado antes de mutar; conserva permisos de archivos existentes y comprueba identidad, checksum y modo. Nuevos archivos usan 0600 y directorios 0700. Solo actualiza el manifiesto después de verificar el resultado completo.

Ante fallo previo a publicar el manifiesto, restaura exclusivamente cambios propios verificables. Una escritura incompleta, un cambio externo que impide rollback o un fallo de limpieza posterior a publicar deja recuperación pendiente; no se sobrescribe ni se anuncia éxito. Se conservan directorios, también los nuevos que queden vacíos tras rollback. No hay atomicidad multiarchivo, garantía ante pérdida de energía ni protección contra reemplazos hostiles entre comprobaciones y syscalls. No borrar el journal para eludir el bloqueo.

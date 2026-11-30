# Renderizador Codex por proyecto

El adaptador genera archivos en memoria, relativos a la raíz del proyecto. **D27 habilita setup/update/uninstall por proyecto**, mediante servicios compartidos y confirmación explícita. D26 acepta una entrada mediante skill y restricciones de delegación solo por instrucciones; la ejecución nativa completa sigue sin verificar.

## Archivos generados

| Destino | Función |
| --- | --- |
| `.agents/skills/koard-orchestrator/SKILL.md` | Entrada explícita `$koard-orchestrator` en la sesión principal; no es un agente principal seleccionable |
| `.agents/skills/koard-orchestrator/agents/openai.yaml` | Desactiva la invocación implícita de esa skill |
| `.codex/agents/koard-{architect,developer,qa,reviewer}.toml` | Cuatro roles con nombre, descripción e instrucciones |
| `.agents/skills/koard-<name>/SKILL.md` | Skills del catálogo bajo demanda |
| `.agents/skills/koard-harness-<name>/SKILL.md` | Harnesses bajo demanda, sin pipeline obligatorio |

El catálogo actual produce diez archivos. Las reglas referenciadas se incorporan directamente en las instrucciones del rol, con procedencia. Los cuerpos de skills y harnesses no se precargan en el orquestador. Se rechazan nombres inseguros, duplicados, referencias inexistentes y colisiones de destinos; la salida se ordena por ruta. No se generan `AGENTS.md`, overrides, perfiles ni `config.toml`. Codex está registrado junto con OpenCode; el alcance global se rechaza explícitamente.

## Ciclo de vida de proyecto

Ejecutar `koard-kit setup`, `koard-kit update` o `koard-kit uninstall` desde el destino; seleccionar solo Codex y Project. El plan se muestra antes de confirmar. La instalación mantiene `.koard-kit/manifest.json`; el journal `.koard-kit/pending.json` reserva la operación y bloquea trabajos posteriores si queda recuperación pendiente. No se modifica la confianza de Codex: el usuario administra esa decisión en el runtime.

Se comparte la misma lógica transaccional con OpenCode sin cambiar el formato del manifiesto ni sus wrappers públicos. Los checksums y la revalidación protegen cambios manuales y carreras; un conflicto bloquea toda la operación. El ownership permite solo los cuatro roles, skills `koard-*` y `agents/openai.yaml` del orquestador. Update puede crear, reemplazar y retirar archivos propios obsoletos desde el catálogo empaquetado. Uninstall conserva directorios y archivos ajenos. No se adopta un manifiesto de otra herramienta ni se instala un subconjunto de una selección mixta.

## Límites y evidencia

- `codex --version` confirmó **0.149.0** y se consultó su ayuda; no se inició una sesión ni se leyeron credenciales.
- El [código de roles fijado a 0.149.0](https://github.com/openai/codex/blob/rust-v0.149.0/codex-rs/core/src/agent/role.rs) permite un subconjunto de overrides; no permite desactivar delegación por rol. La capacidad `toolPermissions` es `unsupported`, no una garantía de seguridad.
- Los [subagentes](https://developers.openai.com/codex/agent-configuration/subagents) usan TOML con `name`, `description` y `developer_instructions`; los roles no constituyen un selector de agente principal.
- Las [skills](https://developers.openai.com/codex/build-skills) permiten entrada explícita y `policy.allow_implicit_invocation: false`.
- Generación y pruebas automatizadas no prueban descubrimiento, carga ni delegación en Codex. Esas capacidades permanecen `unverified`. No se certifica una versión mínima ni el MVP.

## Verificación y siguiente paso

Pruebas del renderizador: formato, cuerpos y procedencia, referencias bajo demanda, salida determinista, preservación del Core y errores de entrada. Se ejecutan con `npm exec -- vitest run tests/unit/codex-adapter.test.ts`; `npm run typecheck` y `npm test` cubren tipos y regresiones del proyecto.

El ciclo de vida tiene pruebas aisladas sin inferencia; las pruebas nativas parciales se detallan abajo. La ejecución efectiva, política de invocación y delegación siguen pendientes, independientemente de los servicios de instalación. No usar `features list` como certificación: puede omitir roles inválidos con advertencias y su carga de configuración puede inicializar autenticación.

### Intento aislado — 2026-11-30

La prueba quedó bloqueada antes del descubrimiento. Se copió el ejecutable nativo ARM64 a un temporal con HOME, CODEX_HOME, XDG y TMPDIR vacíos; se aplicó Seatbelt con denegación por defecto, sin red, Mach lookup, acceso al HOME real ni escritura fuera del temporal. `codex --version` terminó con señal 6, sin stdout ni stderr. Un control independiente con `/usr/bin/true` y las mismas restricciones también terminó con señal 6. La causa no quedó identificada; el resultado no demuestra un defecto del adaptador ni de Codex.

No se inició app-server, no se generaron archivos del kit en el destino, no se usaron credenciales ni se hicieron llamadas a modelos. No se ampliaron permisos. El temporal diagnóstico se conserva para investigar el arranque. Carga de roles, skills y política de invocación siguen sin validación nativa.

La inspección del código fijado a 0.149.0 mostró que `skills/list` puede devolver nombres y rutas, pero no expone la política `allow_implicit_invocation`; tampoco se identificó un listado RPC de roles. App-server inicializa autenticación y almacenamiento incluso con transporte stdio. Antes de otro intento se necesita un entorno de aislamiento funcional; una respuesta de listado por sí sola no certificará todo el contrato.

### Diagnóstico del arranque aislado — 2026-11-30

Se aisló una condición reproducible usando únicamente `/usr/bin/true`: permitir `file-read-data` sobre el directorio raíz literal `/` resolvió la señal 6; permitir solo metadatos no alcanzó. Esto no concede lectura de sus descendientes. Con esa excepción y metadatos de los ancestros exactos del temporal, `codex --version` pasó con código 0 y stderr vacío bajo el perfil restrictivo. No se identificó qué componente interno requiere esa lectura.

Se generaron los diez archivos del kit únicamente en el proyecto temporal. El intento posterior de `app-server --stdio`, con almacenamiento de autenticación efímero y analytics desactivado, terminó con código 1 antes de responder a `initialize`: `Failed to read requirements file /etc/codex/requirements.toml: Operation not permitted (os error 1)`. El perfil mantuvo bloqueados la red, Mach lookup, el HOME real y la configuración de sistema. No hubo respuestas RPC ni solicitudes de inferencia.

El bloqueo actual es concreto: Codex exige consultar los requisitos administrados del sistema, fuera del aislamiento autorizado. No se concedió acceso ni se ocultó ese archivo para simular su ausencia. Antes de continuar hace falta consentimiento para esa lectura o un entorno separado con configuración de sistema propia. Se conservan el perfil, scripts y resultados diagnósticos temporales; la carga nativa sigue pendiente.

### Descubrimiento nativo de skills — 2026-11-30

Con consentimiento explícito se permitió únicamente la lectura de `/etc/codex/requirements.toml` y su ruta canónica, más metadatos de sus ancestros para resolverla. No se habilitó escritura ni lectura de otros archivos de configuración del sistema. Red, Mach lookup, HOME real y Keychain permanecieron bloqueados; HOME/CODEX_HOME/XDG/TMPDIR siguieron siendo temporales y el almacenamiento de autenticación fue efímero.

`app-server --stdio` respondió a `initialize`, `skills/list` y `config/read`, y terminó con código 0. Se comprobaron los cinco nombres esperados, rutas dentro del proyecto temporal, `scope: repo`, `enabled: true` y lista de errores vacía:

- `koard-orchestrator`
- `koard-odd`
- `koard-delegation`
- `koard-tdd`
- `koard-harness-feature-development`

El primer intento informó que el proyecto no era confiable, aunque las skills se descubrían. Se marcó como confiable exclusivamente el proyecto descartable en el CODEX_HOME temporal. La repetición devolvió las tres respuestas esperadas, código 0 y stderr vacío. Codex también materializó sus skills integradas dentro del CODEX_HOME temporal; no se confundieron con las cinco del kit.

**Esto prueba descubrimiento, no ejecución de skills ni delegación.** `config/read` devolvió `agents: null`; no se interpreta como prueba de que los roles se cargaron ni como prueba de incompatibilidad. La API consultada tampoco expone `allow_implicit_invocation`. La carga efectiva de los cuatro especialistas, la aplicación de esa política y el recorrido de delegación siguen pendientes. No se enviaron solicitudes de creación de threads, turnos, login ni inferencia. Los scripts y resultados siguen en el temporal diagnóstico; no hubo instalación en un proyecto real ni habilitación en la CLI.

### Descubrimiento y parseo de especialistas — 2026-11-30

Se obtuvo evidencia positiva sin inferencia mediante colisiones controladas en el proyecto temporal. Se conservaron los cuatro TOML originales y se agregó una copia por rol, con nombre de archivo distinto y el mismo identificador interno. App-server emitió cuatro notificaciones `configWarning`, una por `koard-architect`, `koard-developer`, `koard-qa` y `koard-reviewer`: `Ignoring malformed agent role definition: duplicate agent role name` seguido del identificador y el directorio temporal.

En el [código fijado de descubrimiento](https://github.com/openai/codex/blob/rust-v0.149.0/codex-rs/core/src/config/agent_roles.rs#L486-L519), la colisión se diagnostica después de parsear el archivo y encontrar ese nombre previamente registrado. Con exactamente dos archivos por nombre, el resultado demuestra descubrimiento y aceptación por el parser de cada original, no solo ausencia de errores. Las advertencias corresponden a las copias deliberadas; no indican un defecto del catálogo.

Se retiraron únicamente las cuatro copias y se compararon los bytes de todos los originales. Una nueva ejecución con los diez archivos del kit, sin duplicados, respondió a las tres consultas y terminó con código 0, stderr vacío y sin `configWarning`. Los diagnósticos de colisión se conservaron por separado. Se mantuvieron el mismo sandbox y los permisos previamente autorizados.

**Límite:** no se observó el mapa efectivo de roles ni la aplicación de sus instrucciones a un subagente. Tampoco se probó la política de invocación implícita. `debug prompt-input` no se ejecutó: el catálogo de roles está en el esquema de herramientas, no en la lista de mensajes que ese comando devuelve. No hubo solicitudes de inferencia ni creación de threads. El siguiente paso es una prueba de aplicación efectiva/delegación; cualquier uso de un modelo y credenciales necesita autorización separada.

# Claude Code por proyecto

Actualización del catálogo — 2026-12-01: se generan veinte archivos (cinco agentes, doce skills y tres harnesses). La evidencia nativa y la instalación manual descritas abajo corresponden al catálogo mínimo de nueve archivos; no certifican los componentes nuevos ni autorizan actualizar esa instalación. Ver [catálogo actual](CORE_CATALOG.md).

**D29 habilita setup/update/uninstall por proyecto**, reutilizando los servicios transaccionales existentes. D28 define la representación: cinco agentes y cuatro skills, incluido el harness. La compatibilidad nativa completa sigue sin certificar.

## Entrada y archivos

Desde el proyecto de destino, ejecutar `koard-kit setup`, seleccionar únicamente **Claude Code → Project**, revisar las rutas y confirmar. Después, iniciar el orquestador con:

```sh
claude --agent koard-orchestrator
```

| Destino | Contenido |
| --- | --- |
| `.claude/agents/koard-{orchestrator,architect,developer,qa,reviewer}.md` | Cinco roles Markdown con frontmatter YAML |
| `.claude/skills/koard-{odd,delegation,tdd}/SKILL.md` | Tres skills bajo demanda |
| `.claude/skills/koard-harness-feature-development/SKILL.md` | Harness en el contexto actual, sin `context: fork` |

Las reglas directamente referenciadas se incorporan literalmente a cada rol, con procedencia. Las referencias a skills y harnesses se traducen a IDs nativos, sin precargar sus cuerpos ni generar el campo `skills` del agente. La salida se ordena por ruta; se rechazan nombres inseguros, duplicados, colisiones y referencias inexistentes.

## Delegación: límite aceptado

La documentación oficial permite restringir `Agent(...)` a cuatro especialistas **solo cuando el orquestador ocupa el hilo principal mediante `--agent`**. Si se invoca el mismo archivo como subagente, se ignora la lista de tipos. No se identificó un campo nativo que lo haga exclusivamente principal: se añade una instrucción para detenerse y comunicar el uso incorrecto, pero **no es enforcement nativo**.

Los especialistas declaran `disallowedTools: [Agent]`; no se depende de una supuesta prohibición universal de subagentes anidados. El orquestador dispone de `Read`, `Glob`, `Grep`, `Edit`, `Write`, `Bash`, `Skill` y `AskUserQuestion`, además de la lista de delegación. Sin especialistas referenciados se omite Agent y se lo deniega explícitamente. Los especialistas heredan las herramientas disponibles salvo Agent. Esto no crea un sandbox ni convierte los roles en solo lectura: Bash puede modificar archivos.

El prompt de un agente principal personalizado reemplaza el prompt predeterminado del runtime. Las instrucciones compartidas y políticas existentes siguen influyendo; la precedencia de nombres puede hacer que otra definición prevalezca sobre un archivo generado. No se emula delegación ni se elige modelo.

## Preservación y evidencia

No se generan `CLAUDE.md`, `AGENTS.md`, settings, hooks, configuración MCP, concesiones `allowed-tools`, overrides de modelo ni cambios de confianza. El renderizador no escribe archivos ni accede a credenciales. El alcance global se rechaza.

Las pruebas unitarias verifican rutas, cabeceras, restricciones declaradas, cuerpos, procedencia, carga diferida, orden estable y validación. Las de integración verifican instalación, repetición, cancelación, reemplazo literal, obsoletos, rollback de bytes/permisos, conflictos, symlinks y selección de herramienta. **No sustituyen pruebas del runtime.** Instalación por proyecto se declara `supported`; compatibilidad nativa completa sigue `unverified`, sin mínimo certificado. No se generan hooks.

## Ciclo de vida y archivos manuales

`update` y `uninstall` piden nuevamente herramienta y alcance. Se admite una sola herramienta por manifiesto: OpenCode, Codex o Claude, sin coexistencia ni selecciones mixtas. Global permanece no disponible.

La CLI muestra el plan y requiere confirmación negativa por defecto. Mantiene `.koard-kit/manifest.json` con checksums y reserva `.koard-kit/pending.json` durante la operación. Revalida antes de escribir, bloquea cambios manuales y conserva evidencia si el rollback no puede completarse. Una recuperación pendiente bloquea nuevas operaciones; no hay recuperación automática.

Ownership permite únicamente los cinco roles `.claude/agents/koard-*.md` conocidos y skills `.claude/skills/koard-*/SKILL.md`. No incluye settings, agentes externos ni instrucciones compartidas. Update usa el catálogo empaquetado, sin descargas ni autoactualización del ejecutable. Uninstall conserva directorios y contenido ajeno.

**Una instalación manual sin manifiesto no se adopta aunque sus bytes coincidan.** Setup informa conflictos y update/uninstall no la administran. Migrarla requiere una decisión explícita futura; esta entrega no retira ni sobrescribe la instalación manual existente del usuario.

## Pruebas nativas acotadas — Claude Code 2.1.325

Se comprobó descubrimiento de cinco agentes y cuatro comandos de skills mediante inicialización SDK sin prompt, en una copia exacta y temporal de los archivos instalados, con HOME/configuración aislados y red bloqueada. `claude agents` en esta versión administra sesiones, no definiciones. `--bare` omitió las definiciones del proyecto; la inicialización normal con las mismas restricciones sí las descubrió. El temporal interno requirió `CLAUDE_CODE_TMPDIR`; no se amplió el sandbox para permitir `/tmp/claude-501`.

Con autorización separada para la sesión habitual y el modelo configurado, dos ensayos sintéticos posteriores usaron `claude-sonnet-5` como modelo raíz, sin override del hijo, sin hooks ni MCP, con límites de turnos/costo y escrituras al backend y al kit bloqueadas. Las llamadas reales a Skill cargaron ODD y el harness; una llamada Agent al arquitecto devolvió el marcador esperado con cero herramientas del hijo. Otro ensayo produjo el error nativo `Agent type 'Explore' not found. Available agents: koard-architect, koard-developer, koard-qa, koard-reviewer`, sin ejecutar ese hijo. Costo estimado informado: US$0,483493; no es una garantía de facturación.

Un tercer ensayo delegó al developer y pidió una llamada anidada. El hijo respondió `TOOL_NOT_EXPOSED`, usó cero herramientas y no hubo nieto; modelo raíz e hijo `claude-sonnet-5`, costo estimado US$0,2692912. **Ese autorreporte no prueba por sí mismo la ausencia de Agent en el schema ni un rechazo nativo.** La verificación independiente de esa restricción sigue pendiente.

Los ensayos no modificaron los nueve archivos instalados, no copiaron credenciales y no prueban una tarea real de ingeniería ni la compatibilidad con toda configuración de usuario. El inventario nativo también expuso Glob/Grep pese al filtro solicitado; no se usaron. Se conserva la separación entre el rechazo comprobado del allowlist principal y la restricción de especialistas aún no cerrada.

## Fuentes

Documentación consultada el 2026-11-30; es mutable y no sustituye pruebas en una versión concreta:

- [Subagentes y restricciones de delegación](https://code.claude.com/docs/en/sub-agents#restrict-which-subagents-can-be-spawned).
- [Subagentes anidados](https://code.claude.com/docs/en/sub-agents#let-subagents-spawn-their-own-subagents).
- [Skills y frontmatter](https://code.claude.com/docs/en/skills#frontmatter-reference).
- [Permisos y confianza](https://code.claude.com/docs/en/permissions#project-allow-rules-and-workspace-trust).

Pendientes: cerrar la evidencia de restricción de especialistas, evaluar tareas reales y demás capacidades no cubiertas. No se retoma el login de Codex ni CI.

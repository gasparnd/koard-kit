# Renderizador Claude Code por proyecto

**D28 habilita generación en memoria y pruebas, no instalación.** El catálogo actual produce nueve archivos relativos al proyecto. No se registra Claude en los servicios ni en la CLI; `setup/update/uninstall` siguen sin admitirlo.

## Entrada y archivos

La entrada prevista, después de una instalación futura, es:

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

Las pruebas unitarias verifican rutas, cabeceras, restricciones declaradas, cuerpos, procedencia, carga diferida, orden estable, validación y ausencia de registro en CLI. **No verifican descubrimiento, ejecución, carga de skills o enforcement en Claude Code.** Esas capacidades se declaran `unverified`; instalación y hooks generados, `unsupported`. No se certifica una versión mínima ni se ejecuta el binario nativo.

## Fuentes

Documentación consultada el 2026-11-30; es mutable y no sustituye pruebas en una versión concreta:

- [Subagentes y restricciones de delegación](https://code.claude.com/docs/en/sub-agents#restrict-which-subagents-can-be-spawned).
- [Subagentes anidados](https://code.claude.com/docs/en/sub-agents#let-subagents-spawn-their-own-subagents).
- [Skills y frontmatter](https://code.claude.com/docs/en/skills#frontmatter-reference).
- [Permisos y confianza](https://code.claude.com/docs/en/permissions#project-allow-rules-and-workspace-trust).

Siguiente incremento posible: validación nativa aislada con autorización específica; conectar el ciclo de vida requiere un alcance separado. No se retoma el login de Codex ni CI.

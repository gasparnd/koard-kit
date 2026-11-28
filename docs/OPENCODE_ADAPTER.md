# Primer incremento del adaptador OpenCode V2

Estado: renderizador puro registrado internamente, probado con fixtures; no instala archivos ni distribuye todavía un catálogo completo. No hay certificación de runtime ni compatibilidad V1.

## Generación y destinos

`createDefaultAdapterRegistry().get('opencode')` devuelve el adaptador. `generate(core, scope)` devuelve archivos y advertencias sin I/O, red ni acceso al entorno. Los destinos son relativos a una raíz OpenCode explícita:

- Proyecto: `openCodeRoot('project', { project })` devuelve `<project>/.opencode`.
- Global: `openCodeRoot('global', { globalConfig })` usa el directorio OpenCode que le proporciona el llamador, no el home ni el directorio padre de configuración.

Por ejemplo, el destino completo de `agents/koard-orchestrator.md` en proyecto es `<project>/.opencode/agents/koard-orchestrator.md`. La futura instalación debe resolver HOME/XDG/overrides con evidencia, comprobar que la raíz sea válida y pasar los archivos al planificador. No se adivinan estas variables ni se crean directorios. No se toca `AGENTS.md`, `opencode.json`, built-ins o configuración existente.

## Agentes y delegación

Los nombres del Core admitidos son `orchestrator`, `architect`, `developer`, `qa`, `reviewer`; se convierten a IDs `koard-*`. Todos declaran `mode` explícitamente: `primary` para el orquestador y `subagent` para los especialistas. No se emite `model` ni `default_agent`.

Cada agente declara primero `permissions: [{ action: subagent, resource: '*', effect: deny }]`. Solo el orquestador añade permisos `allow` para los especialistas nombrados en sus referencias `agents`; un orquestador sin esas referencias no recibe permisos de delegación. Los especialistas permanecen sin excepciones. La política del prompt pide trabajo inline por defecto y delegación justificada por tarea/reglas, no una cadena obligatoria de roles.

Esto regula la herramienta nativa, no constituye un sandbox de procesos o scripts, ni prueba que el modelo cumpla condiciones semánticas. Las reglas se fusionan con configuración externa y otras reglas posteriores pueden cambiar el resultado. No se impide que agentes externos invoquen agentes del kit. El enforcement efectivo sigue **no verificado**.

## Skills y límites del incremento

Skills en `skills/koard-<name>/SKILL.md`, con nombre/ID prefijado, descripción, cuerpo, licencia, compatibilidad y metadatos portables. Los metadatos `opencode/*` se rechazan para no activar controles nativos implícitos. El límite de 64 caracteres corresponde al nombre original del Core; el prefijo puede superarlo en el destino V2, cuya documentación no impone ese límite portable.

Referencias a agentes y skills se expresan por sus IDs nativos, sin expandir ni precargar sus cuerpos. Las skills se solicitan por la herramienta nativa cuando son necesarias. Orden de archivos, referencias, permisos y metadatos estable; contenido/procedencia reproducibles.

Reglas y harnesses todavía se rechazan con `Rule and harness rendering is not implemented.`; no se devuelve un resultado parcial ni se los presenta como activos. Definir su representación es el siguiente punto de decisión. El catálogo de ingeniería completo corresponde a la etapa 7.

Instalación, reglas y hooks se declaran no soportados en este incremento. Agentes, skills, subagentes, delegación y permisos se declaran no verificados en runtime: los tests de bytes no sustituyen el descubrimiento ni enforcement real. La CLI conserva su comportamiento anterior y no instala.

## Evidencia

Fuentes consultadas el 2026-11-28: [agentes y modos](https://opencode.ai/docs/agents), [permisos](https://opencode.ai/docs/permissions), [skills](https://opencode.ai/docs/skills) y [configuración](https://opencode.ai/docs/config). Se usan campos V2, no aliases legacy.

Las pruebas comparan archivos golden para ambos alcances, el orden deny/allow y la prohibición de delegación de especialistas. También comprueban raíces explícitas, ausencia de modelos, entradas no soportadas, determinismo y registro. Smoke nativo, versión mínima e instalación repetida: pendientes; la etapa 4 no está completa.

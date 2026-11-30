# Renderizador Codex por proyecto

El adaptador genera archivos en memoria, relativos a la raíz del proyecto. **No está habilitado en setup/update/uninstall ni instala configuración real.** D26 acepta una entrada mediante skill y restricciones de delegación solo por instrucciones.

## Archivos generados

| Destino | Función |
| --- | --- |
| `.agents/skills/koard-orchestrator/SKILL.md` | Entrada explícita `$koard-orchestrator` en la sesión principal; no es un agente principal seleccionable |
| `.agents/skills/koard-orchestrator/agents/openai.yaml` | Desactiva la invocación implícita de esa skill |
| `.codex/agents/koard-{architect,developer,qa,reviewer}.toml` | Cuatro roles con nombre, descripción e instrucciones |
| `.agents/skills/koard-<name>/SKILL.md` | Skills del catálogo bajo demanda |
| `.agents/skills/koard-harness-<name>/SKILL.md` | Harnesses bajo demanda, sin pipeline obligatorio |

El catálogo actual produce diez archivos. Las reglas referenciadas se incorporan directamente en las instrucciones del rol, con procedencia. Los cuerpos de skills y harnesses no se precargan en el orquestador. Se rechazan nombres inseguros, duplicados, referencias inexistentes y colisiones de destinos; la salida se ordena por ruta. No se generan `AGENTS.md`, overrides, perfiles ni `config.toml`; tampoco se cambia el registro predeterminado de adaptadores. El alcance global se rechaza explícitamente.

## Límites y evidencia

- `codex --version` confirmó **0.149.0** y se consultó su ayuda; no se inició una sesión ni se leyeron credenciales.
- El [código de roles fijado a 0.149.0](https://github.com/openai/codex/blob/rust-v0.149.0/codex-rs/core/src/agent/role.rs) permite un subconjunto de overrides; no permite desactivar delegación por rol. La capacidad `toolPermissions` es `unsupported`, no una garantía de seguridad.
- Los [subagentes](https://developers.openai.com/codex/agent-configuration/subagents) usan TOML con `name`, `description` y `developer_instructions`; los roles no constituyen un selector de agente principal.
- Las [skills](https://developers.openai.com/codex/build-skills) permiten entrada explícita y `policy.allow_implicit_invocation: false`.
- Generación y pruebas automatizadas no prueban descubrimiento, carga ni delegación en Codex. Esas capacidades permanecen `unverified`. No se certifica una versión mínima ni el MVP.

## Verificación y siguiente paso

Pruebas del renderizador: formato, cuerpos y procedencia, referencias bajo demanda, salida determinista, preservación del Core y errores de entrada. Se ejecutan con `npm exec -- vitest run tests/unit/codex-adapter.test.ts`; `npm run typecheck` y `npm test` cubren tipos y regresiones del proyecto.

El siguiente incremento requiere validar carga nativa en un entorno aislado antes de conectar servicios de instalación. No usar `features list` como certificación: puede omitir roles inválidos con advertencias y su carga de configuración puede inicializar autenticación.

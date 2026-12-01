# koard-kit

Kit liviano de ingeniería asistida por IA. Su objetivo es generar agentes, skills, reglas y harnesses para herramientas existentes, sin ejecutar modelos ni administrar credenciales.

## Estado actual

**Setup, update y uninstall disponibles por proyecto para OpenCode, Codex o Claude Code, una herramienta por instalación.** La ejecución nativa completa todavía no está certificada.

- `--help`, `--version` y ayuda por comando disponibles.
- `setup` permite elegir varias herramientas y alcance global/proyecto en una terminal interactiva.
- Global, otras herramientas y selecciones mixtas se rechazan sin escribir. No se puede agregar Codex a un manifiesto existente de OpenCode ni viceversa.
- Los tres comandos muestran un plan y requieren confirmación, negativa por defecto. Un conflicto bloquea toda la operación.
- `update` usa el catálogo incluido, sin descargas ni autoactualización del ejecutable. `uninstall` elimina solo archivos administrados sin cambios manuales y conserva directorios y contenido ajeno.
- No hay publicación NPM/Homebrew ni compatibilidad certificada con runtimes todavía.
- El catálogo mínimo contiene cinco roles, tres skills, tres reglas y un harness; ver [formato del Core](docs/CORE_FORMAT.md).

## Desarrollo local

Requiere Node.js 24 y NPM. Desde el repositorio:

```sh
npm ci --ignore-scripts
npm run typecheck
npm test
node dist/cli.js --help
node dist/cli.js --version
node dist/cli.js setup
```

`npm test` compila y ejecuta la suite; `npm run test:unit` ejecuta las pruebas unitarias y `npm run test:integration` compila y prueba el ejecutable en procesos separados. No se necesita ninguna cuenta de IA para estos tests.

## Uso del wizard

En `setup`, seleccionar herramientas con espacio y confirmar con Enter; elegir el alcance con las flechas y Enter. Ctrl+C cancela. Si stdin o stdout no son una terminal, el comando falla explícitamente en lugar de quedar esperando.

Ejecutar desde el proyecto de destino. Elegir **Codex → Project**, **OpenCode → Project** o **Claude Code → Project**, revisar las rutas y confirmar. `update` y `uninstall` vuelven a pedir herramienta y alcance; no los deducen del manifiesto. Codex usa `.codex/agents` y `.agents/skills`, incluyendo la entrada explícita `$koard-orchestrator`. Claude usa `.claude/agents` y `.claude/skills`; se inicia con `claude --agent koard-orchestrator`. No se modifican `AGENTS.md`, `CLAUDE.md`, configuración compartida, modelos, confianza del proyecto ni credenciales. Ver [límites de Codex](docs/CODEX_ADAPTER.md) y [Claude](docs/CLAUDE_ADAPTER.md).

Las instalaciones manuales sin manifiesto no se adoptan: sus archivos se preservan y bloquean setup aunque coincidan con el catálogo. Update/uninstall solo administran una instalación registrada por el kit.

| Resultado | Código de salida |
| --- | --- |
| Ayuda o versión | 0 |
| Operación completada o instalación sin cambios | 0 |
| Argumentos inválidos, error o funcionalidad aún no implementada | 1 |
| Cancelación del wizard | 130 |

Los pasos se registran en `src/setup/steps.ts`; `runWizard` los ejecuta secuencialmente con contexto compartido. La interfaz de prompts es sustituible para probar elecciones y cancelación sin usar la terminal real.

## Límites de seguridad

Las escrituras de proyecto requieren confirmar el plan. Los tests usan directorios temporales; no necesitan cuentas, modelos ni credenciales. Los checksums, revalidación y journal protegen el ciclo de vida; una recuperación pendiente bloquea nuevas operaciones y no se resuelve automáticamente. El proyecto usa la [licencia MIT](LICENSE), conserva los [avisos de terceros](THIRD_PARTY_NOTICES.md) y el paquete permanece privado hasta autorizar su publicación.

Los destinos del MVP son Codex, Claude Code y OpenCode. Copilot en VS Code queda diferido fuera del MVP (D30). Usar Copilot como proveedor de OpenCode no requiere otro adaptador.

## Documentación

Empezar por [PRD](docs/PRD.md), [arquitectura](docs/ARCHITECTURE.md), [compatibilidad](docs/PROVIDER_COMPATIBILITY.md), [plan](docs/IMPLEMENTATION_PLAN.md) y [decisiones](docs/DECISIONS.md). El progreso de esta entrega está en [fundamentos CLI](odd/tasks/cli-foundations.md).

Gentle AI v5.0.0 es la referencia metodológica aprobada, fijada a un commit. Ver [procedencia y avisos](THIRD_PARTY_NOTICES.md) y el estado de las etapas en el [plan](docs/IMPLEMENTATION_PLAN.md).

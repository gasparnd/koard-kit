# koard-kit

Kit liviano de ingeniería asistida por IA. Su objetivo es generar agentes, skills, reglas y harnesses para herramientas existentes, sin ejecutar modelos ni administrar credenciales.

## Estado actual

**Fundamentos de la CLI en desarrollo; todavía no instala configuraciones.**

- `--help`, `--version` y ayuda por comando disponibles.
- `setup` permite elegir varias herramientas y alcance global/proyecto en una terminal interactiva.
- El wizard recopila opciones, pero termina con código 1 indicando que la instalación aún no está implementada.
- `update` y `uninstall` informan la misma limitación sin modificar archivos.
- No hay publicación NPM/Homebrew ni compatibilidad certificada con runtimes todavía.
- El parser del Core y el registro de adaptadores ya tienen contratos y pruebas con fixtures. No hay catálogo de agentes ni adaptadores nativos instalables todavía; ver [formato del Core](docs/CORE_FORMAT.md).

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

| Resultado | Código de salida |
| --- | --- |
| Ayuda o versión | 0 |
| Argumentos inválidos, error o funcionalidad aún no implementada | 1 |
| Cancelación del wizard | 130 |

Los pasos se registran en `src/setup/steps.ts`; `runWizard` los ejecuta secuencialmente con contexto compartido. La interfaz de prompts es sustituible para probar elecciones y cancelación sin usar la terminal real.

## Límites de seguridad

Esta entrega no escribe en configuraciones globales ni de proyecto. Los tests usan directorios temporales y variables de entorno aisladas. El proyecto usa la [licencia MIT](LICENSE) y el paquete permanece privado hasta autorizar su publicación; no se copió contenido sustancial de Gentle AI en el código. Al reutilizarlo, se conservarán sus avisos de copyright y licencia.

Los destinos previstos son Codex, Claude Code, Copilot en VS Code y OpenCode. Usar Copilot como proveedor de OpenCode no requiere otro adaptador.

## Documentación

Empezar por [PRD](docs/PRD.md), [arquitectura](docs/ARCHITECTURE.md), [compatibilidad](docs/PROVIDER_COMPATIBILITY.md), [plan](docs/IMPLEMENTATION_PLAN.md) y [decisiones](docs/DECISIONS.md). El progreso de esta entrega está en [fundamentos CLI](odd/tasks/cli-foundations.md).

Gentle AI v5.0.0 es la referencia metodológica aprobada, fijada a un commit. Ver [procedencia y avisos](THIRD_PARTY_NOTICES.md) y el estado de las etapas en el [plan](docs/IMPLEMENTATION_PLAN.md).

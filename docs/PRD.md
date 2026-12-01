# koard-kit — Requisitos del producto

Estado: arquitectura, stack y plan incremental aprobados.
Fecha: 2026-11-27. La implementación está autorizada dentro del plan, una vez resueltas las decisiones que bloqueen cada etapa.

## Objetivo

Distribuir mediante una CLI un entorno liviano de ingeniería asistida por IA, independiente del modelo y proveedor de inferencia. Comenzará en proyectos personales; su incorporación a un equipo dependerá de evidencia obtenida en proyectos reales.

El kit instala agentes, skills, reglas y harnesses sobre herramientas existentes. No ejecuta modelos ni implementa un runtime multiagente.

## Alcance del MVP

| ID | Requisito y resultado esperado |
| --- | --- |
| P1 | Ejecutable `koard-kit`, distribuible mediante NPM y Homebrew; `--help` y `--version` funcionan después de instalarlo. |
| P2 | `setup` interactivo selecciona múltiples herramientas y un alcance global o de proyecto; informa combinaciones no soportadas. |
| P3 | Un Core Markdown genera configuraciones deterministas para Codex, Claude Code y OpenCode. Copilot en VS Code queda fuera del MVP (D30). |
| P4 | El wizard admite pasos registrados secuencialmente con contexto compartido; cancelar antes de aplicar no modifica archivos de destino. |
| P5 | Un plan previo detecta conflictos; la instalación preserva configuraciones existentes, es repetible y registra manifiesto y checksums. |
| P6 | `update` preserva herramientas y alcance, detecta cambios manuales, reconcilia archivos administrados y comunica conflictos y versiones. |
| P7 | `uninstall` elimina solo contenido administrado cuya eliminación sea segura; preserva modificaciones manuales salvo autorización expresa. |
| P8 | Cinco roles: Orchestrator, Architect, Developer, QA Engineer y Reviewer; delegación nativa donde esté documentada y validada. |
| P9 | Skills especializadas, carga bajo demanda cuando el runtime lo permita y validación de todas las referencias del Core. |
| P10 | Harnesses `feature-development`, `bug-fixing` y `refactoring`, con ODD, TDD aplicable, validaciones, bloqueos y aprobaciones. |
| P11 | Tests aislados del home real; evidencia de generación, ciclo de vida, conflictos, cancelación e idempotencia. |
| P12 | Documentar uso, instalación, actualización, desinstalación y limitaciones; no presentar compatibilidad documental como prueba de runtime. |

Copilot en VS Code queda diferido fuera del MVP por decisión del usuario (D30); no es un criterio de aceptación ni un bloqueo para esta entrega. Copilot como proveedor de modelos dentro de OpenCode utiliza el adaptador de OpenCode y no requiere un adaptador propio. Copilot CLI independiente y el agente cloud de GitHub también quedan fuera del MVP.

## Experiencia de instalación

1. Elegir herramientas mediante selección múltiple.
2. Elegir alcance: usuario o directorio del proyecto actual.
3. Generar y validar el plan; resolver conflictos antes de aplicar.
4. Aplicar con recuperación ante fallos parciales.
5. Mostrar herramientas, alcance, componentes, archivos, versión, advertencias y capacidades no soportadas.

El kit no configura credenciales, no elige modelos automáticamente y no activa permisos elevados. La autenticación corresponde a cada herramienta.

## Core inicial

- **Skills:** `planning`, `delegation`, `tdd`, `odd`, `system-design`, `architecture`, `clean-code`, `debugging`, `testing`, `refactoring`, `code-review`, `security`.
- **Reglas:** ingeniería, arquitectura, seguridad, testing, Git, dependencias, errores y mantenibilidad.
- **Agentes:** el orquestador interpreta el objetivo y coordina; Architect diseña; Developer implementa; QA valida aceptación; Reviewer analiza defectos y riesgos con evidencia.
- **Harnesses:** objetivos, fases, entradas, salidas, roles, skills, validaciones, finalización, reintentos acotados y aprobación humana.

Los roles no son una cadena obligatoria en cada tarea. El orquestador puede implementar directamente y delega por razones concretas, siguiendo la adaptación de Gentle AI definida en [arquitectura](ARCHITECTURE.md#odd-tdd-y-delegación).

## Autonomía y seguridad

Una vez aprobado un plan, el agente puede implementar, probar, refactorizar y corregir dentro de su alcance. Requiere autorización explícita para cambios de alcance, nuevas dependencias, operaciones destructivas, commits, push y publicación.

Nunca sobrescribir instrucciones ajenas silenciosamente, exponer secretos, ignorar pruebas fallidas o declarar exitosas pruebas no ejecutadas. Un protocolo Markdown orienta al agente; no constituye una barrera de seguridad ejecutable.

## Fuera de alcance

Backend, base de datos, Docker obligatorio, servicios propios en background, inferencia propia, motor de workflows, dashboard, marketplace, telemetría, cuentas, facturación, administración empresarial, sincronización cloud, packs por lenguaje, selección automática de modelos y administración de servidores MCP.

No se incorporan Engram, CodeGraph ni el motor RDD como dependencias del producto por adoptar ideas de Gentle AI.

## Aceptación y evaluación

El MVP requiere satisfacer P1–P12, pasar las pruebas automatizadas y registrar las limitaciones de pruebas manuales. NPM/Homebrew no se consideran disponibles hasta verificar paquetes publicados e instalación real con autorización.

La evaluación posterior comparará tareas equivalentes con y sin kit: tokens, costo por tarea completada, tiempo, calidad, correcciones manuales y cumplimiento de reglas. Registrar modelo, runtime, versiones y condiciones; no inferir causalidad de una única ejecución ni introducir telemetría automática.

## Documentos normativos

- [Arquitectura](ARCHITECTURE.md): límites, formatos y seguridad.
- [Compatibilidad](PROVIDER_COMPATIBILITY.md): evidencia y restricciones por herramienta.
- [Plan](IMPLEMENTATION_PLAN.md): entregas y criterios de aceptación aprobados.
- [Decisiones](DECISIONS.md): acuerdos, propuestas y asuntos abiertos.
- [Instrucciones del repositorio](../AGENTS.md): comportamiento de los agentes que trabajan aquí.

# Fundamentos de la CLI de koard-kit

Objetivo: implementar la etapa 1 del plan aprobado; rama actual `develop`, sin commits ni publicación autorizados.
Ruta: implementación inline; pruebas con Vitest y chequeo separado con TypeScript. Entrega local de fundamentos, sin instalador todavía.

## Specs

- S1: “Los comandos requeridos para el MVP son:” `setup`, `update`, `uninstall`, `--version`, `--help`; el nombre acordado posteriormente es `koard-kit`. En esta etapa se implementa la estructura, help/version y se informa explícitamente cuando la persistencia aún no está implementada.
- S2: “Mostrar un selector múltiple que permita elegir uno o varios proveedores:” Codex, Claude Code, GitHub Copilot y OpenCode. Copilot se limita a VS Code; dentro de OpenCode es un proveedor de modelos, no otro destino.
- S3: “Permitir seleccionar entre:” “Instalación global: disponible para todos los proyectos del usuario.” e “Instalación por proyecto: disponible dentro del directorio actual.”
- S4: “Los pasos deben poder registrarse y ejecutarse secuencialmente.” y “Utilizar una arquitectura basada en pasos con un contexto compartido.”
- S5: “Gestionar correctamente la cancelación del setup sin dejar instalaciones parciales.” En esta etapa el wizard solo recopila decisiones y nunca escribe configuraciones.
- S6: “El propio proyecto AI Kit debe desarrollarse utilizando TDD.” y “Las pruebas nunca deben modificar el directorio home real del desarrollador ni las configuraciones existentes de los proveedores.”
- S7: Aprobación inmediata: “si”, en respuesta a “¿Autorizás instalar este conjunto para iniciar los fundamentos de la CLI?” Conjunto: TypeScript 7.0.2, Commander 15.1.0, Clack 1.9.0, Vitest 5.1.2, yaml 2.9.1 y tipos de Node 24. No incorpora otras dependencias directas.

## Tasks

- T1 [S6,S7] inline — completada: 48 paquetes instalados sin scripts; tipos y build pasan; sin commit. Risk: item 5 (dependencias y entorno).
- T2 [S1,S6] inline — completada: 10 tests de integración RED → GREEN; sin commit.
- T3 [S2–S6] inline — completada: 10 tests unitarios RED → GREEN; sin commit.
- T4 [S1–S7] inline + verificación independiente — completada: tipos, 25 tests, build, empaquetado simulado y review nativo sin hallazgos; sin commit.

## Log

- L1 (2026-11-27): pedido inmediato del usuario, literal: “si”. Aprueba instalar las dependencias concretas para iniciar los fundamentos. Plan y `.gitignore` aprobados previamente; commits/push/publicación no autorizados.
- L2: repositorio en `develop`, base observada `2913e99`; preservar cambios existentes de AGENTS.md, PRD, DECISIONS, IMPLEMENTATION_PLAN y `.gitignore`. CodeGraph inicializado mediante el comando nativo tras detectar índice ausente.
- L3: Q01 resuelta por aprobación del conjunto; Node local v24.21.0, npm 11.19.0. Implementación inline: no hay unidades independientes que justifiquen writers paralelos. Se solicitará verificación independiente al final por dependencias/entorno (item 5).
- L4: no hay implementación previa contra la cual ejecutar comparación diferencial de comandos; se cubrirá la interfaz inicial y no se inventará evidencia de comportamiento anterior. TDD no aplica a metadatos de bootstrap; sí a comandos y wizard.
- L5: RED inicial por módulos/ejecutable ausentes; tras agregar contratos vacíos, se observaron 10 fallos funcionales del wizard y 10 del CLI compilado por resultados/salidas faltantes. GREEN: `npm run test:integration` 10/10; `npm run test:unit` 10/10. `npm run typecheck` detectó inferencia demasiado amplia de dos mocks; corregida con tipos explícitos y reejecución exitosa.
- L6: entrypoint separado de `runCli`, prompts inyectables y wizard puro. El CLI declara instalación/update/uninstall no disponibles y no genera manifiestos ni configuraciones. El paquete permanece privado y sin licencia de publicación asignada. Caché y scratch externos se eliminan al cerrar las comprobaciones.
- L7: verifier independiente por item 5: PTY real con selección múltiple, ambos alcances y Ctrl+C en ambos pasos; 5/5 escenarios sin mutación de home/proyecto aislados. Detectó help/version ignorando opciones desconocidas. Se agregaron cinco regresiones RED, se reemplazaron flags de salida inmediata por opciones validadas antes de actuar y se preservó el error de comando desconocido. Recheck acotado: 8/8. Help sigue funcionando; su formato inicial cambió durante la corrección, sin contrato publicado previo.
- L8: `npm run typecheck`, `npm test` (25/25), build y `git diff --check` pasan. `npm pack --dry-run --ignore-scripts --json` enumera ocho archivos (README, package.json y seis JS), no publica ni instala. No se verificó una instalación del tarball ni distribución Homebrew.
- L9: RDD global activo; `review assess` con escalación item 5 devolvió `high/unassessable` por archivos nuevos sin declaración. Se debe obtener inventario canónico con STATUS y declarar el conjunto exacto antes de evaluar; no hay review aprobado ni se infiere riesgo bajo.
- L10: se declaró el inventario exacto de 15 archivos nuevos; assessment `high`, usuario eligió “Revisar este cambio”. Cuatro lentes nativos sin hallazgos; `review-80d3d0720d950c9f` cerrada con `gentle-ai.review-acknowledged/v1`, `authority: burned`, target `sha256:5adb5380c3a7eaa71739db15ef1e3adfe8e5d76584f99f6bfb8c9209e821ea76`. Esta nota de cierre y la actualización de estado del plan son posteriores al candidato revisado; no cambian el código. Caché NPM y scratch del verifier eliminados. Próximo bloqueo: Q03 (licencia propia y referencia inmutable para adaptar el Core).

# Arquitectura de koard-kit

Estado: enfoque general aprobado; detalles señalados como pendientes no autorizan implementación.

## Diseño mínimo

Un repositorio, un paquete y una versión compartida de CLI y Core. Sin monorepo, backend ni runtime propio.

Flujo: **CLI → plan de instalación → validación → aplicación → manifiesto y resumen**.

| Capa | Responsabilidad | No debe hacer |
| --- | --- | --- |
| Core | Definiciones originales de agentes, skills, reglas y harnesses | Conocer rutas de herramientas, credenciales o modelos concretos |
| Adaptadores | Declarar capacidades, resolver destinos y transformar definiciones | Escribir archivos, ejecutar modelos o ocultar incompatibilidades |
| CLI y servicios | Wizard, comandos, conflictos, aplicación, recuperación y manifiesto | Reimplementar la ejecución de agentes o autoactualizar el gestor de paquetes |

Estructura orientativa: `src/commands`, `src/setup`, `src/adapters`, `src/services`, `core/{agents,skills,harnesses,rules}`, `tests/{unit,integration,fixtures}` y `docs`. No crear módulos vacíos solo para completar el árbol.

## Stack aprobado

TypeScript y Node.js; Commander para comandos; Clack para interacción; Vitest para pruebas; `tsc` para compilación y chequeo estático. JavaScript compilado distribuido como paquete ESM. Se aprobó `yaml` 2.9.1 para leer metadatos en la siguiente etapa. Sin bundler ni Zod inicialmente.

Los fundamentos utilizan Node 24 y dependencias exactas en `package.json`/`package-lock.json`; las versiones mínimas de runtimes se cerrarán antes de sus adaptadores. El soporte nativo de TypeScript de Node no reemplaza la distribución de JavaScript compilado. Vitest no reemplaza el chequeo de tipos.

## Contratos propuestos

El wizard y los contratos mínimos del Core/adaptadores ya están implementados; el planificador y la aplicación de cambios siguen pendientes:

- `SetupContext`: herramientas seleccionadas, alcance, raíz explícita y decisiones del usuario. No contiene credenciales.
- `SetupStep`: identificador estable y ejecución sobre el contexto. La cancelación es un resultado explícito que llega al entrypoint.
- `ProviderAdapter`: identificador, capacidades por alcance/versión y generación de archivos a partir del Core y contexto de destino.
- `GeneratedFile`: destino relativo a una raíz permitida, contenido determinista y procedencia. Nunca una ruta arbitraria aceptada sin validar.
- `InstallationPlan`: creaciones, cambios, eliminaciones, conflictos y advertencias. Se valida completo antes de aplicar.

Un registro reúne adaptadores; agregar una herramienta exige implementar el contrato, registrarla y aportar fixtures/tests, sin modificar los adaptadores existentes. Los renderizadores no hacen llamadas de red.

Las capacidades deben poder expresar soportado, no soportado y no verificado, además de alcance, versión y restricciones. Un booleano por proveedor no alcanza para describir diferencias reales de permisos y delegación.

## Representación del Core

Agentes en Markdown con frontmatter YAML: identificador, descripción y referencias a skills, reglas y harnesses. Skills en directorios con `SKILL.md`, siguiendo [Agent Skills](https://agentskills.io/specification). El [contrato mínimo](CORE_FORMAT.md) valida nombres, metadatos y referencias antes de generar archivos. No admite inclusiones de texto: las relaciones recíprocas agente/harness no se expanden y no son ciclos de inclusión.

Los adaptadores convierten a formatos nativos, por ejemplo TOML para agentes Codex. Mantener orden, saltos de línea y serialización estables; no agregar timestamps al contenido generado. La identidad de archivos compartidos entre herramientas debe resolverse en el plan, no con “última escritura gana”.

D19 concreta la representación OpenCode de reglas: incorporar literalmente solo reglas autónomas referenciadas por cada agente, en una pasada y con procedencia. Esto ocurre en el adaptador, no en el parser; no agrega expansión recursiva, lectura dinámica ni modificaciones de instrucciones compartidas.

D20 representa harnesses como skills nativas bajo demanda. El orquestador referencia sus IDs; los cuerpos no se incorporan permanentemente a su prompt. Los roles referenciados no forman una cadena obligatoria ni amplían permisos. La carga es responsabilidad del runtime; el kit solo genera los documentos, sin motor de workflows.

Preferir descubrimiento nativo de skills bajo demanda. Si un runtime exige precarga o no permite asignación explícita, registrar la diferencia de consumo de contexto; no afirmar equivalencia silenciosa.

## ODD, TDD y delegación

ODD significa Organic Driven Development. Se adapta el enfoque de Gentle AI, no su implementación completa:

1. Confirmar si el pedido autoriza cambios; investigar y planificar no autorizan escrituras de producción.
2. Explorar proporcionalmente y resolver incertidumbres relevantes.
3. Trabajar inline por defecto; las tareas pequeñas no requieren una cadena de agentes.
4. Mantener una especificación y progreso recuperables cuando el trabajo no pueda retomarse del pedido y diff solamente.
5. Delegar por exploración extensa, unidades independientes, contexto acumulado o verificación independiente de alto riesgo.
6. Verificar resultados y comunicar evidencia y bloqueos.

El tamaño por sí solo no obliga a delegar. Un agente delegado recibe alcance, referencias, superficie permitida y comprobaciones. No recibe autorización para ampliar el trabajo.

TDD aplicable: ejecutar una prueba que falle por la causa esperada (RED), implementar lo mínimo (GREEN), refactorizar conservando pruebas verdes. Proteger el comportamiento existente afectado. Si no existe una prueba significativa ejecutable, explicar la excepción y usar comprobaciones proporcionales; nunca inventar RED ni resultados.

Los harnesses definen puntos de aprobación y aplican D21: una ronda de corrección dentro del alcance aprobado y una nueva comprobación; si vuelve a fallar, detener la tarea y presentar el bloqueo. No confundir el RED esperado de TDD con un fallo de verificación final. Hooks o permisos nativos pueden reforzar controles donde se verifiquen, pero no se construye un motor para imponer el protocolo.

## Seguridad del ciclo de vida

Propuesta de implementación que deberá demostrar sus propiedades con tests:

- Resolver raíces explícitamente y validar rutas normalizadas; rechazar escapes y destinos ambiguos mediante symlinks.
- Detectar colisiones de archivos, directorios, nombres y destinos entre adaptadores antes de escribir.
- Preservar archivos ajenos. Usar archivos propios e inclusiones nativas cuando existan; cualquier edición necesaria de instrucciones compartidas requiere consentimiento explícito para ese archivo y administra únicamente un bloque delimitado, preservando el resto (D17).
- Comparar checksums con el manifiesto antes de reemplazar o borrar. Revalidar justo antes de aplicar para detectar cambios ocurridos después del plan.
- Preparar escrituras temporales junto al destino y registrar operaciones suficientes para recuperación. Los cambios de múltiples archivos no son una transacción atómica.
- Ante errores o interrupciones, restaurar únicamente cambios propios cuando sea seguro; conservar evidencia de recuperación pendiente y no declarar éxito parcial como completo.
- No borrar directorios completos de configuración. Eliminar solo directorios vacíos registrados como creados por el kit.

## Manifiesto

Registrar `schemaVersion`, `cliVersion`, `coreVersion`, alcance, herramientas, raíces de instalación y archivos administrados con checksums SHA-256; incluir directorios creados y estado de recuperación si resulta necesario. CLI y Core comparten versión en el MVP.

Ubicaciones aprobadas: `<proyecto>/.koard-kit/manifest.json` para proyecto y `~/.koard-kit/manifest.json` para global, sin registro central de proyectos. `update` y `uninstall` requieren selección explícita de alcance y herramientas; sin interacción también se exige esa selección, sin inferir qué instalación modificar.

No confiar en rutas del manifiesto sin validarlas. Rechazar esquemas desconocidos antes de modificar archivos. El ownership de instrucciones compartidas se limita al bloque consentido (D17); la recuperación debe validarse antes de aplicar cambios. No adoptar archivos preexistentes solo porque su contenido coincida.

## Actualización y distribución

`koard-kit update` reconcilia la instalación con el Core empaquetado en la CLI actualmente instalada. Preserva alcance y selección; elimina obsoletos únicamente si siguen siendo contenido propio sin cambios manuales.

El ejecutable se actualiza mediante NPM o Homebrew. La detección de una versión remota disponible debe ser informativa, tolerar falta de red y no modificar el paquete; endpoint y política de consulta pendientes. No duplicar autenticación ni permisos del gestor de paquetes.

NPM publicará JavaScript y assets; Homebrew instalará esa misma versión con su dependencia de Node. CI comprobará tipos, pruebas, compilación y contenido del paquete. Releases y publicación requieren autorización explícita.

## Procedencia y límites

La investigación encontró instrucciones generadas desde Go y secciones compartidas en Gentle AI. Se aprobó v5.0.0 y se fijó el commit `4716b3cbca158c35c3b316dbd517f54e5f240f97`; no seguir `main` automáticamente. Conservar avisos MIT para material sustancial reutilizado; no implicar afiliación. Ver [procedencia y avisos](../THIRD_PARTY_NOTICES.md).

No importar integración Engram, RDD, CodeGraph, telemetría, selección de modelos ni autorización automática de commits. Ver [decisiones](DECISIONS.md) y [compatibilidad](PROVIDER_COMPATIBILITY.md).

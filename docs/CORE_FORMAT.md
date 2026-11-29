# Contrato mínimo del Core

Estado: implementado y probado con fixtures; existe un primer [renderizador OpenCode V2](OPENCODE_ADAPTER.md), pero todavía no hay catálogo completo ni instalación nativa. El parser no descubre ni abre archivos: recibe su contenido como datos.

## Entrada y salida

`parseCore(sources)` recibe una lista de `CoreSource`: `kind` (`agents`, `skills`, `rules`, `harnesses`), `path` identificativo y `content` Markdown. Devuelve un `CoreDefinition` agrupado por categoría, con nombres y referencias ordenados mediante comparación independiente del locale.

`path` es una etiqueta de procedencia para diagnósticos, no un destino de escritura ni una ruta validada para instalación. El descubrimiento de archivos, la correspondencia entre directorio de skill y nombre, y la validación de destinos pertenecen a las etapas de carga/instalación.

Cada documento comienza con frontmatter YAML entre líneas `---`, seguido de instrucciones Markdown no vacías. Se normalizan BOM y finales de línea; se preserva la indentación significativa del cuerpo y se asegura un salto de línea final.

| Campo | Contrato |
| --- | --- |
| `name` | Obligatorio; 1–64 caracteres, letras minúsculas ASCII, dígitos y guiones simples internos |
| `description` | Obligatorio; texto no vacío de hasta 1024 caracteres |
| `agents`, `skills`, `rules`, `harnesses` | Opcionales; listas sin duplicados de nombres existentes en la categoría correspondiente |
| `license` | Opcional; texto no vacío, por ejemplo `MIT` |
| `compatibility` | Opcional; texto no vacío de hasta 500 caracteres |
| `metadata` | Opcional; mapa de strings a strings; valores como versiones deben ir entre comillas |

Campos desconocidos, incluidos `model`, permisos nativos e `include`, se rechazan. También se rechazan YAML inválido, claves duplicadas, tags no reconocidos y aliases. Los errores de YAML no incluyen el contenido del documento.

Esto implementa un subconjunto explícito del frontmatter de Agent Skills, con referencias internas adicionales; no se afirma aceptar todas sus extensiones. Los fixtures usan `skills/<name>/SKILL.md`, pero todavía no se certificó descubrimiento en ningún runtime.

## Referencias sin expansión

En el parser, las referencias representan relaciones, no inclusiones de texto ni ejecución. Un agente puede nombrar un harness que también lo nombra: esa relación recíproca es válida y no se expande recursivamente. No existe un mecanismo `include`, de modo que no se leen archivos recursivamente ni se generan ciclos de inclusión. El adaptador OpenCode compone explícitamente los cuerpos de reglas autónomas referenciadas directamente por agentes; no modifica este contrato del parser ni expande otras relaciones.

La misma palabra puede identificar un agente y una skill; la categoría desambigua. Dos componentes con el mismo nombre dentro de una categoría son un error.

## Adaptadores

`ProviderAdapter` declara `id`, `name`, `capabilities(scope)` y `generate(core, scope)`. La generación es síncrona y devuelve datos: archivos con `path`, `content` y `sources`, más `warnings`. No hace I/O ni requiere credenciales.

Cada capacidad contiene `status` (`supported`, `unsupported`, `unverified`) y `reason`; puede incluir `minimumVersion` y `documentation`. Para cada alcance se declaran instalación, agentes personalizados, skills, subagentes, delegación nativa, reglas, hooks y permisos.

`createAdapterRegistry(adapters)` rechaza IDs vacíos o duplicados, lista en orden estable y falla explícitamente ante IDs desconocidos. No está limitado a los cuatro IDs del wizard. `createDefaultAdapterRegistry()` registra el renderizador OpenCode; la CLI conecta únicamente OpenCode por proyecto mediante el servicio de instalación. El renderizador admite reglas directas en agentes y harnesses como skills bajo demanda; rechaza relaciones no implementadas y colisiones de destinos, y no anuncia capacidades nativas certificadas.

Las interfaces readonly y la ausencia de I/O son contratos de implementación, no un sandbox que pueda impedir efectos laterales de código JavaScript arbitrario. El planificador valida rutas, colisiones y ownership; la futura instalación debe comprobar además capacidades y revalidar antes de escribir. Un `GeneratedFile` por sí solo no autoriza escritura.

## Verificación

`npm run typecheck` y `npm test` verifican tipos, parser, referencias, orden estable, registro y un plan exacto en memoria generado por un adaptador de fixture. Estos tests no sustituyen golden files y pruebas de runtimes de los adaptadores reales.

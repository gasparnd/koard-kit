# Catálogo de ingeniería

`core/` contiene definiciones reales, separadas de `tests/fixtures`: cinco roles, doce skills, ocho reglas y tres harnesses. El contenido previsto del catálogo está definido; su cumplimiento en tareas reales sigue pendiente y no se certifica el comportamiento del runtime.

| Tipo | Incluido |
| --- | --- |
| Agentes | orchestrator, architect, developer, qa, reviewer |
| Skills | planning, delegation, tdd, odd, system-design, architecture, clean-code, debugging, testing, refactoring, code-review, security |
| Reglas | engineering, architecture, security, testing, git, dependencies, errors, maintainability |
| Harnesses | feature-development, bug-fixing, refactoring |

El orquestador trabaja inline por defecto; los especialistas no delegan. Architect y Reviewer inspeccionan sin editar; QA verifica en estado aislado; Developer escribe solo en superficies autorizadas. Todos reciben las reglas comunes. El orquestador referencia las doce skills para su trabajo inline; cada especialista referencia solo las pertinentes. Las skills y los harnesses se cargan bajo demanda mediante el adaptador, no se expanden recursivamente.

El harness `bug-fixing` exige reproducir y distinguir la causa antes de corregir; `refactoring` conserva comportamiento y contrasta una línea base, sin inventar RED cuando no cambia el contrato. Los tres preservan autorización explícita y corrección acotada. El registro de assets es `src/core/catalog.ts`; no se instalan estas skills en el entorno del agente que desarrolla el kit.

D21 permite una ronda de corrección y una nueva verificación, siempre dentro del alcance aprobado. Si vuelve a fallar, la tarea se detiene con un bloqueo explícito. Las instrucciones no implementan un contador ejecutable ni garantizan cumplimiento del modelo.

Las ocho reglas se componen literalmente una vez en cada rol, con procedencia, sin archivos de reglas adicionales en el destino. Las cinco nuevas preservan límites arquitectónicos, evidencia de testing, aprobación de dependencias, fallos observables y cambios mantenibles. Complementan las reglas de ingeniería, Git y seguridad sin reemplazarlas ni ampliar permisos. A diferencia de las skills bajo demanda, acompañan al agente; siguen siendo instrucciones, no barreras ejecutables.

`loadBundledCore()` lee una lista explícita de assets relativos al paquete y reutiliza `parseCore`; no descubre configuración, descarga contenido ni consulta HOME. La misma ruta relativa funciona desde `src/core` y `dist/core`. Errores de lectura o referencias inválidas rechazan la carga completa. `package.json` incluye `core/` y `THIRD_PARTY_NOTICES.md`, además de `dist/`.

Las pruebas cargan el catálogo y ejercitan generación y ciclo de vida en directorios temporales. La salida actual contiene veinte archivos para OpenCode/Claude y veintiuno para Codex, que incluye la política de invocación explícita. No convierten las fixtures en assets de producción ni prueban la carga nativa de los componentes nuevos. Las pruebas nativas anteriores usaron el catálogo mínimo; no certifican esta ampliación. El paquete permanece privado y no se actualizan instalaciones reales automáticamente.

Pendiente: evaluación real del catálogo ampliado, incluidas las reglas, skills y harnesses nuevos. Las pruebas de composición no demuestran que un modelo cumpla las instrucciones.

Procedencia: adaptación acotada de la metodología y contratos de Gentle AI v5.0.0 fijados en D14; [avisos MIT y fuentes](../THIRD_PARTY_NOTICES.md). Sin infraestructura, selección de modelos ni commits automáticos upstream.

Evidencia inicial: RED 2 → GREEN 2; 235 tests, tipos y build pasan. Verificación independiente sin bloqueadores: paquete local de 35 archivos, carga desde tarball extraído fuera de su cwd, assets/notices presentes y sin tests/scratch, instalación y repetición aisladas en ambos alcances. No hubo publicación, instalación de dependencias ni ejecución nativa de OpenCode.

# Catálogo inicial para desarrollo de features

`core/` contiene definiciones reales, separadas de `tests/fixtures`. Es un primer subconjunto del catálogo aprobado, no la etapa 7 completa ni una certificación del runtime.

| Tipo | Incluido |
| --- | --- |
| Agentes | orchestrator, architect, developer, qa, reviewer |
| Skills | odd, tdd, delegation |
| Reglas | engineering, git, security |
| Harness | feature-development |

El orquestador trabaja inline por defecto; los especialistas no delegan. Architect y Reviewer inspeccionan sin editar; QA verifica en estado aislado; Developer escribe solo en superficies autorizadas. Todos reciben las reglas comunes. Las skills y el harness se cargan bajo demanda mediante el adaptador, no se expanden recursivamente.

D21 permite una ronda de corrección y una nueva verificación, siempre dentro del alcance aprobado. Si vuelve a fallar, la tarea se detiene con un bloqueo explícito. Las instrucciones no implementan un contador ejecutable ni garantizan cumplimiento del modelo.

`loadBundledCore()` lee una lista explícita de assets relativos al paquete y reutiliza `parseCore`; no descubre configuración, descarga contenido ni consulta HOME. La misma ruta relativa funciona desde `src/core` y `dist/core`. Errores de lectura o referencias inválidas rechazan la carga completa. `package.json` incluye `core/` y `THIRD_PARTY_NOTICES.md`, además de `dist/`.

Las pruebas cargan el catálogo, generan OpenCode y lo instalan/reinstalan en un directorio temporal. No convierten las fixtures en assets de producción ni prueban el runtime. La CLI ofrece setup inicial OpenCode por proyecto con vista previa y confirmación (D23); el smoke nativo sigue pendiente. El paquete permanece privado; no se publicó ni instaló en configuración real durante las pruebas.

Pendientes del catálogo completo: planning, system-design, architecture, clean-code, debugging, testing, refactoring, code-review, security; reglas de arquitectura, testing, dependencias, errores y mantenibilidad; harnesses bug-fixing y refactoring. Mantenerlos explícitamente pendientes, sin registrar skills inexistentes.

Procedencia: adaptación acotada de la metodología y contratos de Gentle AI v5.0.0 fijados en D14; [avisos MIT y fuentes](../THIRD_PARTY_NOTICES.md). Sin infraestructura, selección de modelos ni commits automáticos upstream.

Evidencia inicial: RED 2 → GREEN 2; 235 tests, tipos y build pasan. Verificación independiente sin bloqueadores: paquete local de 35 archivos, carga desde tarball extraído fuera de su cwd, assets/notices presentes y sin tests/scratch, instalación y repetición aisladas en ambos alcances. No hubo publicación, instalación de dependencias ni ejecución nativa de OpenCode.

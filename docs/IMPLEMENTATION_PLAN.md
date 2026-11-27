# Plan incremental de implementación

Estado: **propuesto, pendiente de aprobación explícita**. Aprobar arquitectura y redactar estos documentos no autoriza código de producción, instalación de dependencias, commits ni publicación.

## Secuencia y criterios de aceptación

| Etapa | Entrega | Criterios de aceptación | Requisitos |
| --- | --- | --- | --- |
| 0 | Cierre de discovery | Resolver bloqueos de DECISIONS.md; fijar versiones, licencia y revisión de referencia; aprobar este plan | P1–P12 |
| 1 | Fundamentos CLI | Help/version y comandos probados por interfaz pública; wizard extensible con prompts sustituibles; cancelación sin escribir | P1,P2,P4 |
| 2 | Core y contratos mínimos | Definiciones validadas, errores por referencias inexistentes, registro de adaptadores, generación determinista sin I/O de escritura | P3,P9 |
| 3 | Planificador y manifiesto | Tests de rutas, conflictos, ownership, esquemas desconocidos y estado de recuperación; home real intacto | P5,P11 |
| 4 | Primer adaptador OpenCode | Fixtures global/proyecto; instalación repetida sin duplicados; smoke test nativo con versión registrada | P2,P3,P5,P8,P9 |
| 5 | Ciclo de vida completo | Update/uninstall preservan cambios ajenos; obsoletos seguros; fallos parciales y cancelación probados; manifiesto consistente | P6,P7,P11 |
| 6 | Adaptadores restantes | Codex, Claude y VS Code incrementalmente; golden files, conflictos entre herramientas y advertencias de limitaciones | P2,P3,P8,P9 |
| 7 | Core de ingeniería completo | Cinco roles, doce skills y tres harnesses; ODD/TDD, referencias y puntos humanos validados sin dependencias Gentle AI | P8,P9,P10 |
| 8 | Distribución y documentación | CI con tipos/tests/build; paquete instalable en entorno aislado; receta Homebrew y publicación autorizadas antes de certificar distribución | P1,P11,P12 |
| 9 | Evaluación real | Evidencia comparable con/sin kit y diferentes modelos; límites documentados; decisión humana sobre adopción en equipo | P12 |

Las etapas 2–4 utilizan un subconjunto mínimo de definiciones para validar el recorrido completo antes de redactar todo el Core. El orden detallado de los adaptadores restantes puede ajustarse por evidencia, sin ampliar alcance.

## Disciplina de pruebas

Para cada comportamiento implementable con una prueba determinista: observar RED por la causa esperada, GREEN y REFACTOR. Incluir regresión del comportamiento existente que comparta código modificado. No exigir una prueba artificial para documentación pasiva; comprobar estructura y consistencia.

| Categoría | Evidencia esperada |
| --- | --- |
| Unitarias | Contratos, referencias, capacidades, checksums, validación de manifiesto y pasos |
| Adaptadores/golden | Bytes estables por herramienta y alcance; archivos y advertencias esperados |
| Integración CLI | stdout, stderr, código de salida y efectos en disco |
| Ciclo de vida | Setup → repetición → modificación manual → update → uninstall |
| Seguridad | Escapes, symlinks, manifiestos manipulados, conflictos y cambios posteriores al plan |
| Recuperación | Fallos inyectados por operación e interrupciones; nada ajeno eliminado |
| Combinaciones | Todas las herramientas/alcances soportados y sus selecciones múltiples, incluyendo destinos compartidos |
| Distribución | Compilación, contenido del paquete y ejecución fuera del árbol fuente |
| Manuales | Descubrimiento de agentes/skills, delegación y permisos en runtimes reales |

Las pruebas de filesystem usan raíces temporales y home/configuración aislados; no heredan credenciales reales. Los tests de renderizado no necesitan red ni modelos. Las pruebas manuales autenticadas requieren autorización del usuario y nunca se declaran aprobadas por inferencia.

## Quality gates previstos

Chequeo de tipos separado de Vitest, suite pertinente, compilación y revisión de cambios. Los comandos exactos se definirán al crear `package.json`; hoy no hay runner instalado ni resultados de ejecución del producto.

Los gates automáticos detectan errores comprobables; no garantizan que un modelo siga una instrucción Markdown. Si falta evidencia, la entrega queda explícitamente pendiente.

## Aprobaciones

- Antes de etapa 1: aprobación explícita de este plan y cierre de decisiones que condicionen esa etapa.
- Durante ejecución: cambios de alcance, nuevas dependencias y operaciones destructivas requieren autorización.
- Commits, push, releases y publicación requieren autorización explícita independiente.
- Si una herramienta no soporta el comportamiento necesario, presentar la limitación y alternativa antes de implementarla.

## Estado inicial

Solo se redactó documentación. No hay implementación, dependencias instaladas, pruebas funcionales ejecutadas ni paquetes publicados. El siguiente paso es revisar [decisiones pendientes](DECISIONS.md#pendientes-antes-de-implementar) y aprobar el plan cuando sus condiciones estén claras.

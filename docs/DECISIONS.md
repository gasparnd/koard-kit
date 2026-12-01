# Registro de decisiones

Actualizado: 2026-11-28. “Aprobado” refleja acuerdos explícitos de la conversación; “pendiente” no es autorización implícita.

## Aprobadas

| ID | Decisión | Motivo y consecuencia |
| --- | --- | --- |
| D01 | Nombre `koard-kit` | Reemplaza el nombre provisional `ai-kit`; ejecutable y documentación usan el nuevo nombre. |
| D02 | Gentle AI como referencia de agentes, skills, ODD y TDD | Adaptar principios y contenido pertinente, no adoptar todo su ecosistema. |
| D03 | Orquestador con implementación inline y delegación por razones | Reemplaza el requisito inicial de coordinación exclusiva; tamaño no obliga a delegar. |
| D04 | Copilot en VS Code y como proveedor dentro de OpenCode | No incluir Copilot CLI ni cloud; el segundo caso usa el adaptador OpenCode. |
| D05 | Autonomía dentro de un plan aprobado | Implementar, probar, refactorizar y corregir; pedir permiso para alcance, nuevas dependencias, operaciones destructivas, push y publicación. Los commits locales están autorizados según D16. |
| D06 | Un repositorio, paquete y tres capas | Core, adaptadores y CLI/servicios; evita monorepo y runtime propio. |
| D07 | TypeScript, Node, Commander, Clack, Vitest y `tsc` | Usar bibliotecas acotadas y compilación simple; parser YAML real, sin Zod ni bundler inicial. Versiones y parser concretos aprobados posteriormente en D12. |
| D08 | CLI y Core con una versión SemVer | Simplifica compatibilidad y distribución; `update` reconcilia assets empaquetados, el gestor actualiza el ejecutable. |
| D09 | Plan previo, manifiesto y checksums | Preservar configuraciones y detectar modificaciones; recuperación sin prometer atomicidad multiarchivo. |
| D10 | Redactar los seis documentos antes de implementar | Autorizado el 2026-11-27; documentos creados antes de aprobar el plan. |
| D11 | Plan incremental aprobado y `.gitignore` autorizado | El usuario respondió: “Si y si tienes que agregar algo al gitignore azlo”. Resolver bloqueos por etapa; no implica permiso de commits ni publicación. |
| D12 | Dependencias concretas aprobadas | Node 24, TypeScript 7.0.2, Commander 15.1.0, Clack Prompts 1.9.0, Vitest 5.1.2, yaml 2.9.1 y tipos Node 24 (resueltos a 24.19.4). Instalación local autorizada; versiones exactas y lockfile. |
| D13 | Licencia MIT para koard-kit | Aprobada el 2026-11-28 con “Si MIT”. Se agrega LICENSE y se sincronizan los metadatos del paquete; conservar avisos de terceros al adaptar contenido. El paquete permanece privado; no autoriza publicación. |
| D14 | Gentle AI v5.0.0 como base fija | Aprobada con “Si”; tag anotado `342eac518753bf1a1cf4c3d140dfb6704898a135`, commit `4716b3cbca158c35c3b316dbd517f54e5f240f97`, verificados por API oficial el 2026-11-28. Referencia reproducible, no dependencia de runtime. Tag sin firma. |
| D15 | Manifiestos y selección explícita (Q04) | Aprobada el 2026-11-28: proyecto en `<proyecto>/.koard-kit/manifest.json`; global en `~/.koard-kit/manifest.json`. `update` y `uninstall` requieren selección explícita de alcance y herramientas, también sin interacción; nunca inferir qué instalación modificar. Sin registro central de proyectos. |
| D16 | Commits locales por unidad coherente | Aprobados el 2026-11-28 para evitar acumular muchos cambios en un solo commit. Mantener código, tests y documentación de cada comportamiento juntos. Por el momento no hacer push ni cambiar de rama; conservar `develop` y no reescribir commits existentes. |
| D17 | Ownership de instrucciones compartidas (Q05) | Aprobada con “Si”: usar archivos propios por defecto. Cuando sea necesario modificar instrucciones compartidas, pedir consentimiento explícito y administrar únicamente un bloque delimitado, preservando el resto. Aprobar esta política no concede consentimiento para editar un archivo compartido concreto. |
| D18 | Roles y delegación OpenCode dentro del kit | Aprobados `koard-orchestrator` como principal y `koard-architect`, `koard-developer`, `koard-qa`, `koard-reviewer` como subagentes. Solo el orquestador puede usar delegación nativa dentro del kit cuando las reglas lo justifiquen; especialistas no delegan. El usuario confirmó que no se modifican agentes externos, modelos ni agente predeterminado. Permisos generados sujetos a validación nativa y precedencia de configuración. |

### D19 — Reglas directas en prompts OpenCode

Aprobada con “perfecto, sigamos con la inrofporacion del prompt. Basase en como estan escritos en gentle ai”: incorporar al prompt de cada agente únicamente las reglas que referencia explícitamente, sin tocar `AGENTS.md`. Adaptar composición por secciones de la revisión D14, no su infraestructura. Orden estable por nombre, contenido literal y procedencia; sin expansión recursiva. Este incremento usa fixtures representativas, no adelanta el catálogo completo ni la decisión de harnesses.

### D20 — Harnesses como skills bajo demanda

Aprobada con “Si” a la propuesta de representar harnesses como skills cargadas por el orquestador cuando la tarea corresponda. Definen objetivo, pasos, verificaciones y aprobaciones; sin pipeline obligatorio de especialistas, motor de ejecución ni cuerpos precargados permanentemente. OpenCode usa IDs `koard-harness-<name>` y rechaza colisiones con skills. La representación no resuelve los reintentos Q06 ni certifica carga nativa; el catálogo completo sigue en etapa 7.

### D21 — Correcciones acotadas de verificación (Q06)

Aprobada con “si”: “una ronda de corrección dentro del alcance aprobado y una nueva comprobación. Si sigue fallando, detener esa tarea y presentar el bloqueo, sin ciclos indefinidos”. Aplica a la verificación del resultado implementado, no al RED esperado de TDD. No amplía alcance ni permisos; una comprobación no disponible o una acción denegada no autoriza reintentos indefinidos. Q06 queda resuelta para los harnesses del catálogo.

### D22 — Primera referencia nativa OpenCode (Q02 parcial)

Aprobada con “si” a usar la versión instalada de OpenCode como primera referencia, con pruebas aisladas, sin tocar configuración real ni usar credenciales. El binario confirmó `opencode v2.2.6` en macOS ARM. Es una versión objetivo de prueba, no una versión mínima certificada. El smoke quedó bloqueado antes del descubrimiento bajo el sandbox; ver [evidencia y límites](PROVIDER_COMPATIBILITY.md#prueba-aislada-de-opencode-226). Q02 sigue pendiente para certificación y demás runtimes.

### D23 — CLI inicial limitada a OpenCode por proyecto

Aprobada con “Si” a conectar `setup` solo para OpenCode por proyecto, con vista previa y confirmación, dejando global y demás herramientas explícitamente no disponibles. Una selección mixta se rechaza completa, sin instalar el subconjunto soportado. La validación nativa sigue pendiente; continuar la integración no equivale a certificarla. Update y uninstall siguen fuera de este incremento.

### D24 — Uninstall seguro por proyecto

Aprobado con “Dale” a implementar `uninstall` seguro de OpenCode por proyecto: vista previa, confirmación y eliminación únicamente de archivos propios sin modificaciones, preservando lo ajeno. Se exige selección explícita de herramienta y alcance. Un conflicto bloquea toda la operación, sin forzar ni retirar un subconjunto; global y demás herramientas siguen fuera de este incremento.

### D25 — Update seguro desde el catálogo empaquetado

Aprobado con “vamos con eso” a `update` seguro para OpenCode por proyecto: comparar instalación y catálogo incluido en la CLI, mostrar cambios, confirmar, preservar archivos modificados o ajenos, actualizar manifiesto y revertir ante fallos cuando sea seguro. No actualiza el ejecutable ni descarga contenido. Selección explícita de OpenCode y Project; conflictos bloquean toda la operación, sin force. La recuperación automática tras interrupciones sigue pendiente.

### D26 — Adaptación explícita de Codex

Aprobada con “Si” el 2026-11-30: entrada del orquestador mediante `$koard-orchestrator`, como skill invocada explícitamente en la sesión principal; cuatro especialistas como roles TOML. En Codex 0.149.0, la prohibición de delegar desde especialistas se expresa únicamente mediante instrucciones, **no es enforcement nativo**. Se acepta esta diferencia sin modificar agentes externos, `AGENTS.md`, configuración compartida, modelos ni permisos globales. Primer incremento: renderizador puro por proyecto y tests; global, registro en servicios/CLI e instalación real quedan pendientes. La versión instalada es referencia de código/documentación, no mínimo certificado.

### D27 — Ciclo de vida Codex por proyecto

Aprobado con “dale” a “setup/update/uninstall de Codex por proyecto”, reutilizando los servicios existentes y pruebas temporales sin autenticación ni modelos. Se habilita una única herramienta seleccionada explícitamente, Codex u OpenCode, conservando preview, confirmación negativa por defecto, ownership, checksums, rollback y rechazo de cambios manuales. No habilita global, selecciones mixtas ni coexistencia en un mismo manifiesto. No modifica configuración compartida, confianza, modelos ni credenciales; no retoma el login bloqueado ni amplía los permisos de red rechazados. Ejecución y delegación nativas de Codex siguen sin verificar.

### D28 — Renderizador Claude con entrada principal explícita

Aprobado con “si” a “¿Aceptás esa entrada explícita y su limitación para implementar primero el renderizador con pruebas, sin habilitar todavía la instalación?”. Entrada prevista: `claude --agent koard-orchestrator`; cinco agentes Markdown y skills/harnesses bajo demanda. La lista `Agent(...)` restringe tipos solo en el hilo principal; si el orquestador se invoca como subagente, la lista se ignora. Se acepta advertir y pedir detención mediante instrucciones, sin presentarlo como enforcement nativo. Los especialistas declaran denegación de Agent. Sin cambios en configuración compartida, modelos, confianza ni credenciales. Global, servicios/CLI y pruebas nativas quedan fuera. Ver [representación y evidencia](CLAUDE_ADAPTER.md).

### D29 — Ciclo de vida Claude por proyecto

Aprobado con “Vamos con l 1” a “Cerrar Claude: ciclo de vida seguro y comprobar que los especialistas no puedan delegar”. Se habilitan setup/update/uninstall por proyecto reutilizando las transacciones existentes, con una herramienta explícita por instalación, confirmación, preservación y rollback. No se adopta ni sobrescribe automáticamente la instalación manual del backend. Global, combinaciones, recuperación automática, nuevas dependencias y CI siguen fuera. La prueba nativa sintética reutiliza la sesión/modelo configurados ya autorizados, sin modificar el backend ni copiar credenciales; su evidencia no se sustituye por afirmaciones del modelo.

### D30 — Copilot fuera del MVP

El 2026-12-01 el usuario indicó: “ignoremos copilot para el nvp”. Copilot en VS Code queda fuera del MVP; sus tareas de implementación y validación dejan de bloquear esta entrega. Los destinos del MVP son OpenCode, Codex y Claude Code. Se conserva la investigación de Copilot como referencia futura, sin compromiso de implementación ni eliminación de código existente. Copilot como proveedor dentro de OpenCode sigue usando el adaptador OpenCode; no requiere un adaptador propio. No cambian los demás requisitos, las limitaciones nativas pendientes ni las autorizaciones de publicación.

## Pendientes antes de implementar

Resolver cada punto antes de la etapa que dependa de él; no requiere decidir detalles de publicación para empezar a diseñar tests locales.

| ID | Decisión pendiente | Propuesta o evidencia | Bloquea |
| --- | --- | --- | --- |
| Q02 | Mínimos de runtimes del MVP; versión/harness de VS Code diferidos por D30 | La documentación actual no equivale a validación en versiones instaladas | Certificación de OpenCode, Codex y Claude; VS Code no bloquea el MVP |
| Q07 | Plataformas de distribución iniciales | macOS para Homebrew; confirmar alcance de Linux/Windows y pruebas NPM | CI y distribución |
| Q08 | Identidad NPM/GitHub/tap y consulta de versiones | No asumir disponibilidad del nombre ni cuentas; chequeo remoto informativo y tolerante a falta de red | Publicación y aviso de actualización |

## Referencia Gentle AI

Se eligió [v5.0.0](https://github.com/Gentleman-Programming/gentle-ai/releases/tag/v5.0.0), fijada al commit `4716b3cbca158c35c3b316dbd517f54e5f240f97`. Los avisos y límites están en [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). Las diferencias observadas en `main` no se importan automáticamente.

- [Routing generado](https://github.com/Gentleman-Programming/gentle-ai/blob/4716b3cbca158c35c3b316dbd517f54e5f240f97/internal/components/agentguidance/routing.go): referencia de autorización, clasificación, delegación y test-first.
- [Composición del orquestador](https://github.com/Gentleman-Programming/gentle-ai/blob/4716b3cbca158c35c3b316dbd517f54e5f240f97/internal/components/agentguidance/orchestrator.go): expansión específica por runtime.
- [Secciones compartidas](https://github.com/Gentleman-Programming/gentle-ai/blob/4716b3cbca158c35c3b316dbd517f54e5f240f97/internal/assets/skills/_shared/odd-orchestrator-sections.md): variantes de instrucciones.
- [Worker](https://github.com/Gentleman-Programming/gentle-ai/blob/4716b3cbca158c35c3b316dbd517f54e5f240f97/internal/assets/opencode/agents/gentle-ai-worker.md), [explorer](https://github.com/Gentleman-Programming/gentle-ai/blob/4716b3cbca158c35c3b316dbd517f54e5f240f97/internal/assets/opencode/agents/gentle-ai-explore.md) y [verifier](https://github.com/Gentleman-Programming/gentle-ai/blob/4716b3cbca158c35c3b316dbd517f54e5f240f97/internal/assets/opencode/agents/gentle-ai-verify.md): referencias de responsabilidades, no equivalencias uno a uno con los cinco roles de koard-kit.
- [Licencia MIT de la revisión fijada](https://github.com/Gentleman-Programming/gentle-ai/blob/4716b3cbca158c35c3b316dbd517f54e5f240f97/LICENSE): copyright 2025 Gentleman Programming; preservar aviso y permiso cuando corresponda.

Los enlaces usan la revisión fija; no se descarga contenido upstream durante instalación. No reutilizar marcas ni insinuar afiliación.

## Referencias del stack

[Node y TypeScript](https://nodejs.org/api/typescript.html), [módulos TypeScript](https://www.typescriptlang.org/docs/handbook/modules/reference.html), [Commander](https://github.com/tj/commander.js), [Clack](https://github.com/bombshell-dev/clack), [Vitest](https://vitest.dev/guide/), [Agent Skills](https://agentskills.io/specification) y [AGENTS.md](https://agents.md/).

## Historial de cambios de intención

1. `ai-kit` era provisional; el usuario eligió `koard-kit`.
2. ODD estaba sin definir; se eligió Gentle AI como referencia y su comportamiento de orquestación.
3. La prohibición inicial de implementación directa del orquestador quedó reemplazada por D03.
4. “GitHub Copilot” se concretó en VS Code y proveedor dentro de OpenCode, no CLI/cloud.
5. Se aprobaron autonomía, arquitectura, stack y documentación; no código de producción ni commits.
6. Posteriormente se aprobó el plan de implementación y agregar lo necesario a `.gitignore` (D11); Q09 queda resuelta. Las aprobaciones separadas y Q01–Q08 siguen vigentes.
7. El usuario aprobó el conjunto de dependencias (D12), cerrando Q01. Q02–Q08 permanecen abiertas. Los scripts de instalación de dependencias se desactivaron; la caché de NPM se ubicó fuera del repositorio.
8. El usuario aprobó MIT (D13), resolviendo la parte de licencia de Q03. La revisión upstream sigue pendiente; no se autorizaron commits ni publicación.
9. Se aprobó v5.0.0 (D14), cerrando Q03; referencia fijada a su commit. La etapa 2 implementa contratos y fixtures propios, no copia un catálogo upstream ni cambia las autorizaciones del proyecto.

10. El usuario aprobó Q04 y commits locales: “Si, lo apruebo. Tambien te pido que crees commits para no tener un solo commt con muchos cambios pero no hagas push ni cambios de rama por el momento”. D15 y D16 registran el alcance; Q05 sigue pendiente.

## Comprobación del entorno para Q01

Node local: `v24.21.0`; NPM: `11.19.0`. Los metadatos del [registro NPM](https://registry.npmjs.org/) indican que las versiones elegidas admiten Node 24: Commander requiere `>=22.12.0`, Clack `>=20.12.0`, Vitest `^22.12.0 || ^24.0.0 || >=26.0.0`, TypeScript `>=16.20.0` y YAML `>=14.6`. Se instalaron 48 paquetes contando transitivas y opcionales; los resultados observados se registran en `odd/tasks/cli-foundations.md`.

# Registro de decisiones

Actualizado: 2026-11-28. “Aprobado” refleja acuerdos explícitos de la conversación; “pendiente” no es autorización implícita.

## Aprobadas

| ID | Decisión | Motivo y consecuencia |
| --- | --- | --- |
| D01 | Nombre `koard-kit` | Reemplaza el nombre provisional `ai-kit`; ejecutable y documentación usan el nuevo nombre. |
| D02 | Gentle AI como referencia de agentes, skills, ODD y TDD | Adaptar principios y contenido pertinente, no adoptar todo su ecosistema. |
| D03 | Orquestador con implementación inline y delegación por razones | Reemplaza el requisito inicial de coordinación exclusiva; tamaño no obliga a delegar. |
| D04 | Copilot en VS Code y como proveedor dentro de OpenCode | No incluir Copilot CLI ni cloud; el segundo caso usa el adaptador OpenCode. |
| D05 | Autonomía dentro de un plan aprobado | Implementar, probar, refactorizar y corregir; pedir permiso para alcance, nuevas dependencias, operaciones destructivas, commits, push y publicación. |
| D06 | Un repositorio, paquete y tres capas | Core, adaptadores y CLI/servicios; evita monorepo y runtime propio. |
| D07 | TypeScript, Node, Commander, Clack, Vitest y `tsc` | Usar bibliotecas acotadas y compilación simple; parser YAML real, sin Zod ni bundler inicial. Versiones y parser concretos aprobados posteriormente en D12. |
| D08 | CLI y Core con una versión SemVer | Simplifica compatibilidad y distribución; `update` reconcilia assets empaquetados, el gestor actualiza el ejecutable. |
| D09 | Plan previo, manifiesto y checksums | Preservar configuraciones y detectar modificaciones; recuperación sin prometer atomicidad multiarchivo. |
| D10 | Redactar los seis documentos antes de implementar | Autorizado el 2026-11-27; documentos creados antes de aprobar el plan. |
| D11 | Plan incremental aprobado y `.gitignore` autorizado | El usuario respondió: “Si y si tienes que agregar algo al gitignore azlo”. Resolver bloqueos por etapa; no implica permiso de commits ni publicación. |
| D12 | Dependencias concretas aprobadas | Node 24, TypeScript 7.0.2, Commander 15.1.0, Clack Prompts 1.9.0, Vitest 5.1.2, yaml 2.9.1 y tipos Node 24 (resueltos a 24.19.4). Instalación local autorizada; versiones exactas y lockfile. |
| D13 | Licencia MIT para koard-kit | Aprobada el 2026-11-28 con “Si MIT”. Se agrega LICENSE y se sincronizan los metadatos del paquete; conservar avisos de terceros al adaptar contenido. El paquete permanece privado; no autoriza publicación. |

## Pendientes antes de implementar

Resolver cada punto antes de la etapa que dependa de él; no requiere decidir detalles de publicación para empezar a diseñar tests locales.

| ID | Decisión pendiente | Propuesta o evidencia | Bloquea |
| --- | --- | --- | --- |
| Q02 | Versión/harness objetivo de VS Code y mínimos de runtimes | La documentación actual no equivale a validación en versiones instaladas | Certificación de adaptadores |
| Q03 | Revisión exacta de Gentle AI | Licencia propia resuelta en D13. Falta elegir una referencia inmutable; conservar avisos MIT upstream para reutilización sustancial | Adaptación de contenido |
| Q04 | Ubicación de manifiestos y selección de instalación | Distinguir global/proyecto sin inferir qué instalación desea actualizar o eliminar el usuario | Ciclo de vida |
| Q05 | Ownership de instrucciones compartidas | Preferir archivos propios e inclusiones; definir consentimiento y preservación de fragmentos antes de editar archivos ajenos | Instalador |
| Q06 | Límite de reintentos y validaciones por harness | Reintentos finitos y bloqueo explicado; no copiar toda la máquina RDD | Harnesses |
| Q07 | Plataformas de distribución iniciales | macOS para Homebrew; confirmar alcance de Linux/Windows y pruebas NPM | CI y distribución |
| Q08 | Identidad NPM/GitHub/tap y consulta de versiones | No asumir disponibilidad del nombre ni cuentas; chequeo remoto informativo y tolerante a falta de red | Publicación y aviso de actualización |

## Referencia Gentle AI

La investigación identificó [v5.0.0](https://github.com/Gentleman-Programming/gentle-ai/releases/tag/v5.0.0) y diferencias respecto de `main`. No se ha elegido todavía una revisión para copiar contenido.

- [Routing generado](https://github.com/Gentleman-Programming/gentle-ai/blob/main/internal/components/agentguidance/routing.go): autorización, clasificación, delegación y test-first.
- [Composición del orquestador](https://github.com/Gentleman-Programming/gentle-ai/blob/main/internal/components/agentguidance/orchestrator.go): expansión específica por runtime.
- [Secciones compartidas](https://github.com/Gentleman-Programming/gentle-ai/blob/main/internal/assets/skills/_shared/odd-orchestrator-sections.md): variantes de instrucciones.
- [Worker](https://github.com/Gentleman-Programming/gentle-ai/blob/main/internal/assets/opencode/agents/gentle-ai-worker.md), [explorer](https://github.com/Gentleman-Programming/gentle-ai/blob/main/internal/assets/opencode/agents/gentle-ai-explore.md) y [verifier](https://github.com/Gentleman-Programming/gentle-ai/blob/main/internal/assets/opencode/agents/gentle-ai-verify.md): referencias de responsabilidades, no equivalencias uno a uno con los cinco roles de koard-kit.
- [Licencia MIT de v5.0.0](https://github.com/Gentleman-Programming/gentle-ai/blob/v5.0.0/LICENSE): copyright 2025 Gentleman Programming; preservar aviso y permiso cuando corresponda.

Los enlaces a `main` son evidencia de investigación, no una dependencia mutable de instalación. No reutilizar marcas ni insinuar afiliación.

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

## Comprobación del entorno para Q01

Node local: `v24.21.0`; NPM: `11.19.0`. Los metadatos del [registro NPM](https://registry.npmjs.org/) indican que las versiones elegidas admiten Node 24: Commander requiere `>=22.12.0`, Clack `>=20.12.0`, Vitest `^22.12.0 || ^24.0.0 || >=26.0.0`, TypeScript `>=16.20.0` y YAML `>=14.6`. Se instalaron 48 paquetes contando transitivas y opcionales; los resultados observados se registran en `odd/tasks/cli-foundations.md`.

# Third-party notices

## Gentle AI — methodology reference

Source: https://github.com/Gentleman-Programming/gentle-ai

Approved reference: v5.0.0, commit `4716b3cbca158c35c3b316dbd517f54e5f240f97`.
The annotated tag object is `342eac518753bf1a1cf4c3d140dfb6704898a135`.
The tag-to-commit relationship was checked through GitHub's API on 2026-11-28;
the tag is unsigned. This is a reproducible source reference, not a signature verification.

Gentle AI informs the ODD, TDD, and delegation methodology. It is not
a runtime dependency of koard-kit. The original Core fixtures remain test data.
The rule fixtures in `tests/fixtures/opencode/rules/` adapt authorization and
test-first guidance from the pinned revision's `internal/components/agentguidance/routing.go`
and `internal/assets/opencode/agents/gentle-ai-worker.md`.
Explicit one-pass composition is informed by `internal/components/agentguidance/orchestrator.go`
and `internal/assets/skills/_shared/odd-orchestrator-sections.md` at that same revision.
These are representative test fixtures, not an installed agent catalog.
The harness fixture in `tests/fixtures/opencode/harnesses/feature-development.md`
also adapts the pinned routing and worker guidance into an original, bounded
workflow example, without automatic commits, retry machinery, or runtime services.
The production subset in `core/` adapts the same pinned methodology and the
worker, explorer, and verifier contracts under `internal/assets/opencode/agents/`
into koard-kit's five roles, common rules, three skills, and feature harness.
It excludes upstream infrastructure and automatic delivery authorization.
The MIT notice below applies to this adapted material. Future substantial
adaptations must also identify their source files and retain applicable notices.
No affiliation or endorsement is implied.

License source:
https://github.com/Gentleman-Programming/gentle-ai/blob/4716b3cbca158c35c3b316dbd517f54e5f240f97/LICENSE

```text
MIT License

Copyright (c) 2025 Gentleman Programming

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

NPM dependencies retain their own license files and package metadata. This
notice does not replace the notices distributed with those dependencies.

export const componentKinds = ['agents', 'skills', 'rules', 'harnesses'] as const;
export type ComponentKind = (typeof componentKinds)[number];

export interface CoreSource {
  readonly kind: ComponentKind;
  readonly path: string;
  readonly content: string;
}

export interface CoreComponent {
  readonly name: string;
  readonly description: string;
  readonly body: string;
  readonly source: string;
  readonly references: Readonly<Record<ComponentKind, readonly string[]>>;
  readonly license?: string;
  readonly compatibility?: string;
  readonly metadata?: Readonly<Record<string, string>>;
}

export type CoreDefinition = Readonly<Record<ComponentKind, readonly CoreComponent[]>>;

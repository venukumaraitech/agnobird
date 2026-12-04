/**
 * Product identity, defined in exactly one place (docs/DECISIONS.md, P1). Renaming the
 * product means editing this file (and electron-builder.yml's matching fields).
 */
export const PRODUCT = {
  name: 'Shepherd',
  tagline: 'The visual IDE for Agno',
  appId: 'dev.shepherd.desktop',
  /** File names inside a project folder. */
  manifestFile: 'shepherd.json',
  flowsDir: 'flows',
} as const

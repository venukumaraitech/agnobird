/**
 * Document migrations (docs/DECISIONS.md, D4).
 *
 * Each schema bump adds one pure function `vN -> vN+1` here, plus fixtures and tests.
 * Files are migrated in memory on open; the original stays on disk until the user saves.
 */

export type Migration = (doc: Record<string, unknown>) => Record<string, unknown>

/** Keyed by the version a migration upgrades *from*. Empty while we are on v1. */
export type MigrationTable = Readonly<Record<number, Migration>>

export const FLOW_MIGRATIONS: MigrationTable = {}
export const LAYOUT_MIGRATIONS: MigrationTable = {}

export class MigrationError extends Error {
  override name = 'MigrationError'
}

/** Upgrade a raw document to `target`. Returns the original version it started from. */
export function migrate(
  raw: unknown,
  target: number,
  table: MigrationTable,
): { doc: Record<string, unknown>; from: number } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new MigrationError('Document is not a JSON object')
  }
  let doc = raw as Record<string, unknown>
  const from = doc.schemaVersion
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 1) {
    throw new MigrationError('Document has no valid "schemaVersion"')
  }
  if (from > target) {
    throw new MigrationError(
      `This file was saved by a newer version of Shepherd (schema v${from}; this version supports v${target}). Please update Shepherd.`,
    )
  }
  for (let v = from; v < target; v++) {
    const step = table[v]
    if (!step) throw new MigrationError(`No migration from schema v${v} to v${v + 1}`)
    doc = { ...step(doc), schemaVersion: v + 1 }
  }
  return { doc, from }
}

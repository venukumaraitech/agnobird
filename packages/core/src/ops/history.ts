/**
 * Undo/redo history built on operation inverses (docs/DECISIONS.md, D6).
 *
 * Pure and immutable: every function returns a new history. Entries record who made the
 * change, so the UI can show "Undo: Copilot added 3 components" and MCP edits stay auditable.
 */
import { type Applied, applyOperations, type DocumentState, type Operation } from './operations'

export type ChangeSource = 'user' | 'copilot' | 'mcp' | 'system'

export interface HistoryEntry {
  label: string
  source: ChangeSource
  ops: Operation[]
  inverse: Operation[]
  /** Consecutive entries with the same key inside the window merge into one (drags, typing). */
  coalesceKey?: string
  at: number
}

export interface History {
  past: HistoryEntry[]
  future: HistoryEntry[]
  limit: number
}

export const COALESCE_WINDOW_MS = 1000

export function createHistory(limit = 500): History {
  return { past: [], future: [], limit }
}

export interface CommitInput {
  label: string
  source?: ChangeSource
  coalesceKey?: string
  /** Timestamp override (tests). */
  at?: number
}

/**
 * Apply `ops` to `state` and record them. Returns the original state and history untouched
 * when `ops` is empty. Throws OperationError (state unchanged) when any op is invalid.
 */
export function commit(
  state: DocumentState,
  history: History,
  ops: readonly Operation[],
  input: CommitInput,
): { state: DocumentState; history: History; applied: Applied | null } {
  if (ops.length === 0) return { state, history, applied: null }
  const applied = applyOperations(state, ops)
  const at = input.at ?? Date.now()
  const entry: HistoryEntry = {
    label: input.label,
    source: input.source ?? 'user',
    ops: [...ops],
    inverse: applied.inverse,
    at,
    ...(input.coalesceKey ? { coalesceKey: input.coalesceKey } : {}),
  }
  const last = history.past[history.past.length - 1]
  let past: HistoryEntry[]
  if (
    last &&
    entry.coalesceKey &&
    last.coalesceKey === entry.coalesceKey &&
    last.source === entry.source &&
    at - last.at <= COALESCE_WINDOW_MS
  ) {
    const merged: HistoryEntry = {
      ...last,
      ops: [...last.ops, ...entry.ops],
      inverse: [...entry.inverse, ...last.inverse],
      at,
    }
    past = [...history.past.slice(0, -1), merged]
  } else {
    past = [...history.past, entry]
  }
  if (past.length > history.limit) past = past.slice(past.length - history.limit)
  return { state: applied.state, history: { ...history, past, future: [] }, applied }
}

export const canUndo = (h: History): boolean => h.past.length > 0
export const canRedo = (h: History): boolean => h.future.length > 0

export function undo(
  state: DocumentState,
  history: History,
): { state: DocumentState; history: History } {
  const entry = history.past[history.past.length - 1]
  if (!entry) return { state, history }
  const { state: next } = applyOperations(state, entry.inverse)
  return {
    state: next,
    history: { ...history, past: history.past.slice(0, -1), future: [entry, ...history.future] },
  }
}

export function redo(
  state: DocumentState,
  history: History,
): { state: DocumentState; history: History } {
  const entry = history.future[0]
  if (!entry) return { state, history }
  const applied = applyOperations(state, entry.ops)
  return {
    state: applied.state,
    history: {
      ...history,
      past: [...history.past, { ...entry, inverse: applied.inverse }],
      future: history.future.slice(1),
    },
  }
}

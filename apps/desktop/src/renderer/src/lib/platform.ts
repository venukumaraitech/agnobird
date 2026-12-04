export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** Display a shortcut like "mod+k" as ⌘K on macOS and Ctrl+K elsewhere. */
export function formatShortcut(shortcut: string): string[] {
  return shortcut.split('+').map((part) => {
    const p = part.toLowerCase()
    if (p === 'mod') return isMac ? '⌘' : 'Ctrl'
    if (p === 'shift') return isMac ? '⇧' : 'Shift'
    if (p === 'alt') return isMac ? '⌥' : 'Alt'
    if (p === 'enter') return '↵'
    if (p === 'backspace') return '⌫'
    return part.length === 1 ? part.toUpperCase() : part
  })
}

/** True for the platform's primary modifier (⌘ on macOS, Ctrl elsewhere). */
export function isMod(e: KeyboardEvent | React.KeyboardEvent): boolean {
  return isMac ? e.metaKey : e.ctrlKey
}

/** Whether keyboard focus is in a text field (so global shortcuts should stand down). */
export function isEditingText(): boolean {
  const el = document.activeElement as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

/** Drag-and-drop payload from the palette to the canvas. */
export const DND_MIME = 'application/x-shepherd-component'

export function setDragPayload(e: React.DragEvent, type: string): void {
  e.dataTransfer.setData(DND_MIME, type)
  e.dataTransfer.effectAllowed = 'copy'
}

export function getDragPayload(e: React.DragEvent): string | null {
  return e.dataTransfer.getData(DND_MIME) || null
}

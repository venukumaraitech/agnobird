/**
 * Shepherd's interface glyphs, drawn on the same grid and stroke as the component icons in
 * ./kinds. Names follow the common convention so they read naturally where they are used.
 */
import { Dot, icon } from './icon'
import { LockIcon, ToolIcon } from './kinds'

export { LockIcon as Lock, ToolIcon as Wrench }

const ring = <circle cx="12" cy="12" r="8.5" />

export const AlertCircle = icon(
  'alert-circle',
  <>
    {ring}
    <path d="M12 7.75v5" />
    <Dot cx={12} cy={16.1} />
  </>,
)
export const AlertTriangle = icon(
  'alert-triangle',
  <>
    <path d="M10.3 4.3a2 2 0 0 1 3.4 0l7.1 12.2a2 2 0 0 1-1.7 3H4.9a2 2 0 0 1-1.7-3Z" />
    <path d="M12 9.5v3.75" />
    <Dot cx={12} cy={16.3} />
  </>,
)
export const Info = icon(
  'info',
  <>
    {ring}
    <path d="M12 11v5" />
    <Dot cx={12} cy={7.9} />
  </>,
)
export const CheckCircle2 = icon(
  'check-circle',
  <>
    {ring}
    <path d="m8.4 12.3 2.5 2.5 4.8-5.1" />
  </>,
)
export const XCircle = icon(
  'x-circle',
  <>
    {ring}
    <path d="m9.25 9.25 5.5 5.5M14.75 9.25l-5.5 5.5" />
  </>,
)
export const Check = icon('check', <path d="M5 12.5 9.75 17.25 19.5 7" />)
export const X = icon('x', <path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" />)
export const Plus = icon('plus', <path d="M12 5.5v13M5.5 12h13" />)
export const Minus = icon('minus', <path d="M5.5 12h13" />)
export const ArrowUp = icon('arrow-up', <path d="M12 19V5.5M6.5 11 12 5.5l5.5 5.5" />)
export const ArrowDown = icon('arrow-down', <path d="M12 5v13.5M6.5 13 12 18.5l5.5-5.5" />)
export const ArrowUpRight = icon('arrow-up-right', <path d="M7 17 17 7M8.5 7H17v8.5" />)
export const ChevronDown = icon('chevron-down', <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />)
export const ChevronRight = icon('chevron-right', <path d="m9.5 6.5 5.5 5.5-5.5 5.5" />)
export const MoreHorizontal = icon(
  'more',
  <>
    <Dot cx={6} cy={12} r={1.4} />
    <Dot cx={12} cy={12} r={1.4} />
    <Dot cx={18} cy={12} r={1.4} />
  </>,
)
export const Search = icon(
  'search',
  <>
    <circle cx="10.5" cy="10.5" r="6.25" />
    <path d="m15.25 15.25 4.75 4.75" />
  </>,
)
export const Copy = icon(
  'copy',
  <>
    <rect x="8.5" y="8.5" width="12" height="12" rx="2.5" />
    <path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" />
  </>,
)
export const ExternalLink = icon(
  'external-link',
  <>
    <path d="M14 4h6v6M20 4l-8.5 8.5" />
    <path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" />
  </>,
)
export const Link2 = icon(
  'link',
  <>
    <path d="m9.5 14.5 5-5" />
    <path d="m10.75 6.75 1-1a4 4 0 0 1 5.66 5.66l-1 1M13.25 17.25l-1 1a4 4 0 0 1-5.66-5.66l1-1" />
  </>,
)
export const Eye = icon(
  'eye',
  <>
    <path d="M2.75 12S6.25 5.75 12 5.75 21.25 12 21.25 12 17.75 18.25 12 18.25 2.75 12 2.75 12Z" />
    <circle cx="12" cy="12" r="2.75" />
  </>,
)
export const EyeOff = icon(
  'eye-off',
  <>
    <path d="M6.6 7.4C4.1 9.1 2.75 12 2.75 12S6.25 18.25 12 18.25c1.9 0 3.5-.7 4.9-1.6M10 5.95c.65-.13 1.3-.2 2-.2 5.75 0 9.25 6.25 9.25 6.25a17 17 0 0 1-2.3 3.1" />
    <path d="m4 4 16 16" />
  </>,
)
export const KeyRound = icon(
  'key',
  <>
    <circle cx="8.5" cy="15.5" r="4" />
    <path d="M11.4 12.6 20 4M16.25 7.75 19 10.5M14 10l2 2" />
  </>,
)
export const Loader2 = icon('loader', <path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5" />)
export const Maximize2 = icon(
  'maximize',
  <path d="M14 4h6v6M10 20H4v-6M20 4l-6.25 6.25M4 20l6.25-6.25" />,
)
export const MessageSquare = icon(
  'message',
  <>
    <path d="M5.5 4h13A1.5 1.5 0 0 1 20 5.5v10a1.5 1.5 0 0 1-1.5 1.5H9.5L4 21V5.5A1.5 1.5 0 0 1 5.5 4Z" />
    <path d="M8.5 9h7M8.5 12.5h4.5" />
  </>,
)
export const Brain = icon(
  'thought',
  <>
    <path d="M12 3.5a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3.5Z" />
    <path d="M9.75 19.5h4.5" />
  </>,
)
export const PanelLeftClose = icon(
  'panel-close',
  <>
    <rect x="3.5" y="4" width="17" height="16" rx="3" />
    <path d="M9.5 4v16M16 10l-2 2 2 2" />
  </>,
)
export const PanelLeftOpen = icon(
  'panel-open',
  <>
    <rect x="3.5" y="4" width="17" height="16" rx="3" />
    <path d="M9.5 4v16M14 10l2 2-2 2" />
  </>,
)
export const Play = icon(
  'play',
  <path d="M7.5 5.6v12.8a1 1 0 0 0 1.5.86l10.3-6.4a1 1 0 0 0 0-1.72L9 4.74a1 1 0 0 0-1.5.86Z" />,
)
export const Square = icon('stop', <rect x="6" y="6" width="12" height="12" rx="2.5" />)
export const Undo2 = icon('undo', <path d="M9 4.5 5 8.5l4 4M5 8.5h9.5a5 5 0 0 1 0 10H12" />)
export const Redo2 = icon('redo', <path d="m15 4.5 4 4-4 4M19 8.5H9.5a5 5 0 0 0 0 10H12" />)
export const RotateCcw = icon(
  'restart',
  <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9M4.5 4.5V9H9" />,
)
export const Save = icon(
  'save',
  <>
    <path d="M5.5 4h10L20 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4Z" />
    <path d="M8 4v4h6.5V4M8 20v-5h8v5" />
  </>,
)
export const ScrollText = icon(
  'logs',
  <>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M8 9h8M8 12.5h8M8 16h5" />
  </>,
)
export const SquarePen = icon(
  'new',
  <>
    <path d="M11 4.5H6A1.5 1.5 0 0 0 4.5 6v12A1.5 1.5 0 0 0 6 19.5h12a1.5 1.5 0 0 0 1.5-1.5v-5" />
    <path d="M17.6 3.9a2.05 2.05 0 0 1 2.9 2.9L13 14.3l-3.8.9.9-3.8Z" />
  </>,
)
export const Terminal = icon(
  'terminal',
  <>
    <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
    <path d="m7.5 9.5 2.5 2.5-2.5 2.5M12.5 14.5h4" />
  </>,
)
export const Trash2 = icon(
  'trash',
  <path d="M4.5 7h15M9.5 7V5.25A1.25 1.25 0 0 1 10.75 4h2.5a1.25 1.25 0 0 1 1.25 1.25V7M6.5 7l.8 11.6A1.5 1.5 0 0 0 8.8 20h6.4a1.5 1.5 0 0 0 1.5-1.4L17.5 7M10 11v5M14 11v5" />,
)
export const FolderOpen = icon(
  'folder',
  <path d="M3.5 17.5V6.5A1.5 1.5 0 0 1 5 5h4l2 2.5h6.5A1.5 1.5 0 0 1 19 9v1.5M3.5 17.5l2.1-6a1.5 1.5 0 0 1 1.4-1H20a1 1 0 0 1 .95 1.3l-1.8 5.9a1.5 1.5 0 0 1-1.45 1.05H5a1.5 1.5 0 0 1-1.5-1.25" />,
)
export const Code2 = icon(
  'code',
  <path d="m8.5 7.5-5 4.5 5 4.5M15.5 7.5l5 4.5-5 4.5M13.5 5l-3 14" />,
)
export const FileCode2 = icon(
  'file-code',
  <>
    <path d="M13.5 3.5H7A2.5 2.5 0 0 0 4.5 6v12A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5V9.5Z" />
    <path d="M13.5 3.5v6h6M10 13l-2 2 2 2M14 13l2 2-2 2" />
  </>,
)

/**
 * Agno's team modes (agno.team.TeamMode), explained in plain words for the canvas and inspector.
 * When no mode is set, Agno's team leader coordinates.
 */
export interface TeamModeInfo {
  label: string
  /** One line for the picker. */
  summary: string
}

export const TEAM_MODES: Record<string, TeamModeInfo> = {
  coordinate: {
    label: 'Coordinate',
    summary: 'The leader splits the task, hands parts to members and writes the final answer.',
  },
  route: {
    label: 'Route',
    summary: 'The leader picks the one member best suited to the task and returns its answer.',
  },
  broadcast: {
    label: 'Broadcast',
    summary: 'Every member gets the same task; the leader combines what they send back.',
  },
  tasks: {
    label: 'Tasks',
    summary: 'The leader plans a task list and works through it with members until it is done.',
  },
}

export const DEFAULT_TEAM_MODE = 'coordinate'

export const isTeamModeEnum = (enumClass: string | undefined): boolean =>
  enumClass === 'agno.team.TeamMode'

export function teamModeLabel(value: unknown): string {
  const key = typeof value === 'string' ? value : DEFAULT_TEAM_MODE
  return TEAM_MODES[key]?.label ?? key
}

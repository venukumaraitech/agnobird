import { LogoMark as Mark } from '@shepherd/icons'

/** Shepherd's mark: Shep's head on the dark app-icon tile. */
export function LogoMark({ size = 20 }: { size?: number }) {
  return <Mark size={size} tile />
}

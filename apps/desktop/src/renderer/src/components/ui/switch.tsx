import * as S from '@radix-ui/react-switch'
import { cn } from '@/lib/cn'

export function Switch({
  checked,
  onCheckedChange,
  className,
  ...props
}: {
  checked: boolean
  onCheckedChange: (v: boolean) => void
  className?: string
  id?: string
  'aria-label'?: string
}) {
  return (
    <S.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      className={cn(
        'relative inline-flex h-[18px] w-[30px] shrink-0 items-center rounded-full bg-white/[0.1] transition-colors duration-150 data-[state=checked]:bg-brand',
        className,
      )}
      {...props}
    >
      <S.Thumb className="block size-[14px] translate-x-[2px] rounded-full bg-fg shadow-sm transition-transform duration-150 ease-[var(--ease-out-expo)] data-[state=checked]:translate-x-[14px] data-[state=checked]:bg-brand-fg" />
    </S.Root>
  )
}

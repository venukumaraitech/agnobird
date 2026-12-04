/**
 * Bring your own key. Lists the keys the flow needs (e.g. NVIDIA_API_KEY for the default
 * NVIDIA NIM model), says where to get each one, and saves them to the project's .env, which is
 * git-ignored and never part of the flow or the generated code. Values are never read back.
 */

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { host } from '@/host'
import { cn } from '@/lib/cn'
import { Check, ExternalLink, Eye, EyeOff, KeyRound, Lock } from '@/lib/ui-icons'
import { useDoc } from '@/store/document'
import { requiredKeys, useRuntime } from '@/store/runtime'
import { toast } from '@/store/toasts'
import { useUi } from '@/store/ui'
import { keyInfo } from './keys'

export function KeysDialog() {
  const { open, missing } = useUi((s) => s.keys)
  const setKeys = useUi((s) => s.setKeys)
  const project = useDoc((s) => s.project)
  const flow = useDoc((s) => s.doc.flow)
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [values, setValues] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  // A run is waiting on these keys: saving continues it.
  const forRun = missing.length > 0

  // biome-ignore lint/correctness/useExhaustiveDependencies: recompute when the flow changes
  const names = useMemo(() => [...new Set([...missing, ...requiredKeys()])].sort(), [missing, flow])

  useEffect(() => {
    if (!open || !project) return
    setValues({})
    void host.env.names(project.path).then((n) => setSaved(new Set(n)))
  }, [open, project])

  const entered = Object.fromEntries(Object.entries(values).filter(([, v]) => v.trim()))
  const stillMissing = names.filter((n) => !saved.has(n) && !entered[n])
  const canSave = Object.keys(entered).length > 0 && (!forRun || stillMissing.length === 0)

  const submit = async () => {
    if (!project || !canSave) return
    setBusy(true)
    try {
      await host.env.set(
        project.path,
        Object.fromEntries(Object.entries(entered).map(([k, v]) => [k, v.trim()])),
      )
      setKeys({ open: false })
      if (forRun) void useRuntime.getState().start()
      else {
        toast.success('Keys saved', 'Saved to .env in your project.')
        const { state } = useRuntime.getState().status
        if (state === 'running') void useRuntime.getState().start()
      }
    } catch (e) {
      toast.error('Could not save keys', (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => setKeys({ open: o })}
      title={forRun ? 'Add your API key to run' : 'API keys'}
      description={
        names.length === 0
          ? 'Nothing in this flow needs a key.'
          : forRun
            ? 'Your agents call these services with your own key.'
            : 'Keys your flow uses. Enter a new value to replace a saved one.'
      }
      className="w-[480px]"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
        className="flex flex-col gap-3"
      >
        {names.map((name, i) => (
          <KeyField
            key={name}
            name={name}
            saved={saved.has(name)}
            value={values[name] ?? ''}
            autoFocus={
              i === names.findIndex((n) => !saved.has(n)) ||
              (i === 0 && names.every((n) => saved.has(n)))
            }
            onChange={(v) => setValues((s) => ({ ...s, [name]: v }))}
          />
        ))}
        <div className="flex items-start gap-2 rounded-[9px] bg-ink/[0.03] px-3 py-2.5 text-xs leading-[1.5] text-fg-subtle shadow-[inset_0_0_0_1px_var(--color-line)]">
          <Lock size={13} className="mt-0.5 shrink-0 text-fg-muted" />
          <span>
            Saved only on this computer, in <code className="font-mono text-fg-muted">.env</code>{' '}
            inside your project. It is git-ignored, and never written into your flow or generated
            code.
          </span>
        </div>
        <div className="mt-1 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={() => setKeys({ open: false })}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!canSave || busy}>
            {forRun ? 'Save and run' : 'Save'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

function KeyField({
  name,
  saved,
  value,
  autoFocus,
  onChange,
}: {
  name: string
  saved: boolean
  value: string
  autoFocus: boolean
  onChange(value: string): void
}) {
  const info = keyInfo(name)
  const [show, setShow] = useState(false)
  const id = `key-${name}`
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <KeyRound size={13} className="text-fg-subtle" />
        <label htmlFor={id} className="text-sm font-medium text-fg">
          {info.provider}
        </label>
        <span className="font-mono text-[10.5px] text-fg-faint">{name}</span>
        <span className="flex-1" />
        {saved && !value && (
          <span className="flex items-center gap-1 text-[11px] text-success">
            <Check size={12} /> Saved
          </span>
        )}
        {info.url && (
          <a
            href={info.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-[11px] text-fg-subtle transition-colors hover:text-brand"
          >
            Get a key <ExternalLink size={11} />
          </a>
        )}
      </div>
      <div className="relative">
        <Input
          id={id}
          mono
          type={show ? 'text' : 'password'}
          autoComplete="off"
          autoFocus={autoFocus}
          value={value}
          placeholder={
            saved ? '•••••••••••• (saved, type to replace)' : (info.placeholder ?? 'Paste your key')
          }
          onChange={(e) => onChange(e.target.value)}
          className={cn('pr-8', saved && !value && 'placeholder:text-fg-subtle')}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide key' : 'Show key'}
          className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-[5px] text-fg-faint hover:text-fg-muted"
        >
          {show ? <EyeOff size={13} /> : <Eye size={13} />}
        </button>
      </div>
    </div>
  )
}

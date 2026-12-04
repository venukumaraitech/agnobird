/**
 * First screen: start from a template, open a folder, or jump back into a recent project.
 * Layout and type follow Agno's own product pages: a large, quiet headline, uppercase mono
 * actions, hairline cards.
 */

import type { RecentProject } from '@shared/host'
import { TEMPLATES } from '@shepherd/catalog'
import { ArrowUpRight, FolderOpen, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { LogoMark } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { host } from '@/host'
import { KindTile } from '@/lib/kinds'
import { useDoc } from '@/store/document'
import { newProject, openProject } from './actions'
import { FlowPreview } from './FlowPreview'

function timeAgo(ms: number): string {
  const s = Math.max(0, (Date.now() - ms) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

function shortPath(path: string): string {
  return path.replace(/^\/(Users|home)\/[^/]+/, '~')
}

export function Welcome() {
  const catalog = useDoc((s) => s.catalog)
  const catalogError = useDoc((s) => s.catalogError)
  const [recent, setRecent] = useState<RecentProject[]>([])
  const previews = useMemo(
    () => (catalog ? Object.fromEntries(TEMPLATES.map((t) => [t.id, t.build(catalog)])) : {}),
    [catalog],
  )

  useEffect(() => {
    host.recentProjects().then(setRecent, () => setRecent([]))
  }, [])

  return (
    <div className="relative flex h-full overflow-y-auto">
      <div className="welcome-glow pointer-events-none absolute inset-x-0 top-0 h-[480px]" />
      <div className="relative mx-auto flex w-full max-w-[1120px] flex-col px-12 pt-[8vh] pb-16">
        <div className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.08em] text-fg-subtle uppercase">
          <LogoMark size={18} />
          Shepherd <span className="text-fg-faint">/</span> The visual IDE for Agno
        </div>

        <div className="mt-7 flex flex-wrap items-end justify-between gap-8">
          <div>
            <h1 className="text-[52px] leading-[1.02] font-medium tracking-[-0.04em] text-fg">
              Design agents.
              <br />
              <span className="text-fg-subtle">Ship real Python.</span>
            </h1>
            <p className="mt-5 max-w-[520px] text-[15px] leading-[1.6] text-fg-muted">
              Drag agents, teams and workflows onto a canvas. Shepherd writes idiomatic Agno code as
              you go, and runs it on AgentOS so you can chat with it.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => newProject('blank')}>
              <Plus size={14} /> New project
              <Kbd shortcut="mod+n" className="ml-1 [&_kbd]:bg-white/20 [&_kbd]:text-white" />
            </Button>
            <Button onClick={() => void openProject()}>
              <FolderOpen size={14} /> Open folder
            </Button>
          </div>
        </div>

        <section className="mt-14">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-[19px] font-medium tracking-[-0.02em] text-fg">
              Start from a template
            </h2>
            <span className="font-mono text-[10.5px] tracking-[0.08em] text-fg-faint uppercase">
              Runs on NVIDIA NIM · bring your own key
            </span>
          </div>
          {catalogError && (
            <p className="text-sm text-danger">Component catalog failed to load: {catalogError}</p>
          )}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {TEMPLATES.map((t) => {
              const doc = previews[t.id]
              const blank = !doc || Object.keys(doc.flow.components).length === 0
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={!catalog}
                  onClick={() => newProject(t.id)}
                  className="group flex flex-col overflow-hidden rounded-[12px] border border-line bg-surface text-left transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-[0_12px_32px_-16px_rgb(255_64_23/0.4)] disabled:opacity-50"
                >
                  <div className="welcome-preview relative flex h-[150px] items-center justify-center border-b border-line">
                    {blank || !catalog ? (
                      <span className="flex size-10 items-center justify-center rounded-[10px] border border-dashed border-line-strong text-fg-subtle transition-colors group-hover:border-brand/60 group-hover:text-brand">
                        <Plus size={18} />
                      </span>
                    ) : (
                      <div className="w-full px-3">
                        <FlowPreview doc={doc} catalog={catalog} />
                      </div>
                    )}
                    <ArrowUpRight
                      size={15}
                      className="absolute top-3 right-3 text-fg-subtle opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-fg">{t.title}</span>
                      <span className="ml-auto flex gap-1">
                        {t.kinds
                          .filter((k) => k === 'agent' || k === 'team' || k === 'workflow')
                          .map((k) => (
                            <KindTile key={k} kind={k} size={18} />
                          ))}
                      </span>
                    </div>
                    <div className="mt-1 text-xs leading-[1.5] text-fg-muted">{t.description}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {recent.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-3 text-[19px] font-medium tracking-[-0.02em] text-fg">Recent</h2>
            <ul className="overflow-hidden rounded-[12px] shadow-[inset_0_0_0_1px_var(--color-line)]">
              {recent.slice(0, 6).map((r) => (
                <li key={r.path} className="border-line not-last:border-b">
                  <button
                    type="button"
                    onClick={() => void openProject(r.path)}
                    className="flex h-11 w-full items-center gap-4 px-4 text-left text-sm transition-colors hover:bg-hover"
                  >
                    <span className="font-medium text-fg">{r.name}</span>
                    <span className="truncate font-mono text-[11px] text-fg-subtle">
                      {shortPath(r.path)}
                    </span>
                    <span className="ml-auto shrink-0 font-mono text-[10.5px] tracking-[0.06em] text-fg-faint uppercase">
                      {timeAgo(r.openedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

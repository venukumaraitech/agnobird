import { Roundup } from './brand/Roundup'
import { CodeChapter, RunChapter } from './sections/Chapters'
import { Download } from './sections/Download'
import { Faq } from './sections/Faq'
import { Flock, Promises } from './sections/Flock'
import { Footer } from './sections/Footer'
import { Hero } from './sections/Hero'
import { Nav } from './sections/Nav'
import { Takeaways } from './sections/Takeaways'

/**
 * The page tells Shepherd's story in chapters: a scattered flock (I), rounded up on the canvas
 * (II), every sheep's job written as code (III), out to pasture on a run (IV), and home (V).
 */
export function App() {
  return (
    <>
      <div className="grain pointer-events-none fixed inset-0 z-40 opacity-60" aria-hidden="true" />
      <Nav />
      <main id="top">
        <Hero />
        <Takeaways />
        <Roundup />
        <CodeChapter />
        <RunChapter />
        <Flock />
        <Promises />
        <Download />
        <Faq />
      </main>
      <Footer />
    </>
  )
}

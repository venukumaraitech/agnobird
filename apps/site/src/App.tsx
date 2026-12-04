import { Download } from './sections/Download'
import { Faq } from './sections/Faq'
import { Flock, Promises } from './sections/Flock'
import { Footer } from './sections/Footer'
import { Hero } from './sections/Hero'
import { Nav } from './sections/Nav'
import { Product } from './sections/Product'
import { Takeaways } from './sections/Takeaways'

/** Product first: what Shepherd is, shown with the real app, then how to get it. */
export function App() {
  return (
    <>
      <Nav />
      <main id="top">
        <Hero />
        <Takeaways />
        <Product />
        <Flock />
        <Promises />
        <Download />
        <Faq />
      </main>
      <Footer />
    </>
  )
}

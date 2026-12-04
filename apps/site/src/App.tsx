import { BuildingBlocks } from './sections/BuildingBlocks'
import { CodeSample } from './sections/CodeSample'
import { Download } from './sections/Download'
import { Faq } from './sections/Faq'
import { Footer } from './sections/Footer'
import { Hero } from './sections/Hero'
import { HowItWorks } from './sections/HowItWorks'
import { Nav } from './sections/Nav'

export function App() {
  return (
    <>
      <Nav />
      <main id="top">
        <Hero />
        <HowItWorks />
        <BuildingBlocks />
        <CodeSample />
        <Download />
        <Faq />
      </main>
      <Footer />
    </>
  )
}

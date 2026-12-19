import { About } from './components/About'
import { Contact } from './components/Contact'
import { Experience } from './components/Experience'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { Nav } from './components/Nav'
import { Work } from './components/Work'
import { useDissolveTitles } from './hooks/useDissolveTitles'
import { useReveal } from './hooks/useReveal'

export default function App() {
  useReveal()
  useDissolveTitles()
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Work />
        <About />
        <Experience />
        <Contact />
      </main>
      <Footer />
    </>
  )
}

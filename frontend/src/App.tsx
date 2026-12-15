import Header from './components/Header'
import Hero from './components/Hero'
import HowItWorks from './components/HowItWorks'
import Awareness from './components/Awareness'
import Features from './components/Features'
import Footer from './components/Footer'

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <HowItWorks />
        <Awareness />
        <Features />
      </main>
      <Footer />
    </>
  )
}
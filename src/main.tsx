import {createRoot} from 'react-dom/client'
import {useLayoutEffect} from 'react'
import './globals.css'
import SiteEffects from './SiteEffects'
import {PhoneTiltProvider} from './PhoneTilt'
import {Home, RSVP, CheckIn} from './ui'
const page = location.pathname.split('/').filter(Boolean).pop()
const Page = page === 'check-in' ? CheckIn : page === 'rsvp' ? RSVP : Home
function Invitation() {
  useLayoutEffect(() => {
    // Cross-page links can arrive before React has mounted the destination.
    if (location.hash === '#photos' || location.hash === '#main') {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: 'instant'})
    }
  }, [])

  return <SiteEffects>{Page === Home ? <PhoneTiltProvider><Home /></PhoneTiltProvider> : <Page />}</SiteEffects>
}
createRoot(document.getElementById('root')!).render(<Invitation />)

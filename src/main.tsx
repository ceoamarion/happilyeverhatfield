import {createRoot} from 'react-dom/client'
import './globals.css'
import SiteEffects from './SiteEffects'
import {Home, RSVP, CheckIn} from './ui'
const page = location.pathname.split('/').filter(Boolean).pop()
const Page = page === 'check-in' ? CheckIn : page === 'rsvp' ? RSVP : Home
createRoot(document.getElementById('root')!).render(<SiteEffects><Page /></SiteEffects>)

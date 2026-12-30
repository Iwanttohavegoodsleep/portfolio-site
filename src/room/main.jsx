import { createRoot } from 'react-dom/client'
import './room.css'
import Page from './Page.jsx'
import Plain from './Plain.jsx'

const plain = new URLSearchParams(location.search).has('plain')
createRoot(document.getElementById('root')).render(plain ? <Plain /> : <Page />)

import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'

const root = document.getElementById('root') as HTMLElement
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)
// The build prerenders the page; in dev the root is empty.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)

import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import { runLoader } from './loader'
import './styles/site.css'
import './styles/loader.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// The production build already has the page's HTML in #root (scripts/prerender.mjs);
// the dev server starts with an empty one.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)

runLoader()

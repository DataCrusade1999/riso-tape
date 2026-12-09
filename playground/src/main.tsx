import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// The faces come from the core package's self-hosted build (node packages/core/scripts/build-fonts.mjs).
import '../../packages/core/dist/css/fonts/bricolage-grotesque.css'
import '../../packages/core/dist/css/fonts/grenze-gotisch.css'
import '../../packages/core/dist/css/fonts/sixtyfour.css'
import './styles.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

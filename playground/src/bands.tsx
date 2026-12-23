import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Everything the page prints comes from the core package's build (npm run build at the root).
import '../../packages/core/dist/css/tokens.css'
import '../../packages/core/dist/css/page.css'
import '../../packages/core/dist/css/fonts/bricolage-grotesque.css'
import '../../packages/core/dist/css/fonts/sixtyfour.css'
import '../../packages/core/dist/css/grounds.css'
import '../../packages/core/dist/react/styles.css'
import './styles.css'
import Bands from './bands/Bands.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Bands />
  </StrictMode>,
)

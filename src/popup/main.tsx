import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../ui/theme.css'
import './popup.css'
import { applyCachedPopupSize, watchPopupViewport } from '../ui/popup-size'
import App from './App'

const container = document.getElementById('root')

applyCachedPopupSize()
watchPopupViewport()

if (container) {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../ui/theme.css'
import './popup.css'
import { applyCachedPopupSize } from '../ui/popup-size'
import App from './App'

const container = document.getElementById('root')

applyCachedPopupSize()

if (container) {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

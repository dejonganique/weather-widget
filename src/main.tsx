import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Ubuntu Sans as a variable font: one file covers every weight (100–800)
import '@fontsource-variable/ubuntu-sans/wght.css'
import './styles/widget.scss'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tailwind.css'
import App from './App.jsx'
import { suppressBrowserExtensionErrors } from './utils/errorSuppression'

// Suprimir erros conhecidos de extensões do navegador
suppressBrowserExtensionErrors()

// Forçar HTTPS em produção
if (window.location.protocol === 'http:' && window.location.hostname !== 'localhost') {
  window.location.href = window.location.href.replace('http:', 'https:')
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

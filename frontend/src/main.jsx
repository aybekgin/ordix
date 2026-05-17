import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './i18n'
import App from './App.tsx'
import { initAuth } from './auth/initAuth'

async function bootstrap() {
  // Initialize Keycloak authentication (check if user is logged in)
  await initAuth()

  // Always render app - it will handle authentication state via routing
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

bootstrap()

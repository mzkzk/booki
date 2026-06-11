import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import './i18n'
import { ThemeLangProvider } from './context/ThemeLangContext'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeLangProvider>
      <App />
    </ThemeLangProvider>
  </React.StrictMode>,
)

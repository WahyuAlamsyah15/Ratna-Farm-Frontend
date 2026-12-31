import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import { ProdukProvider } from './context/ProdukContext'
import { KeranjangProvider } from './context/KeranjangContext'
import { AdminAuthProvider } from './context/AdminAuthContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <ProdukProvider>
          <AuthProvider>
            <KeranjangProvider>
              <AdminAuthProvider>
                <App />
              </AdminAuthProvider>
            </KeranjangProvider>
          </AuthProvider>
        </ProdukProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)

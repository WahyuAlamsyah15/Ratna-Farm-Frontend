import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import { ProdukProvider } from './context/ProdukContext'
import { KeranjangProvider } from './context/KeranjangContext'
import { PesananProvider } from './context/PesananContext'
import { AdminAuthProvider } from './context/AdminAuthContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ProdukProvider>
        <AuthProvider>
          <KeranjangProvider>
            <PesananProvider>
              <AdminAuthProvider>
                <App />
              </AdminAuthProvider>
            </PesananProvider>
          </KeranjangProvider>
        </AuthProvider>
      </ProdukProvider>
    </BrowserRouter>
  </StrictMode>,
)

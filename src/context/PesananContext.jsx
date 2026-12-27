import { createContext, useContext } from 'react'

// Semua data pesanan dibaca & ditulis langsung lewat API BE_V2 (tanpa data dummy lokal)
const PesananContext = createContext(null)

export function PesananProvider({ children }) {
  return (
    <PesananContext.Provider
      value={{
        semua: [],
        tambahPesanan: () => {},
        perbaruiPesanan: () => {},
        cariPesanan: () => null,
      }}
    >
      {children}
    </PesananContext.Provider>
  )
}

export function usePesanan() {
  return useContext(PesananContext)
}
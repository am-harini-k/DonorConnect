import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

const INITIAL_DRAFT = {
  fullName: 'Alex Kumar',
  email: 'alex@example.org',
  phone: '+91 98765 43210',
  bloodGroup: '',
  area: 'White Town, Puducherry',
  radius: '5 km',
  alertsEnabled: true,
  availableToDonate: false,
  donorProfileCompleted: false,
}

export function AuthProvider({ children }) {
  const [draft, setDraft] = useState(INITIAL_DRAFT)
  const [isSignedIn, setIsSignedIn] = useState(false)
  const [intendedPath, setIntendedPath] = useState('/dashboard')

  const updateDraft = (patch) =>
    setDraft((prev) => ({ ...prev, ...patch }))

  return (
    <AuthContext.Provider
      value={{
        draft,
        updateDraft,
        isSignedIn,
        setIsSignedIn,
        intendedPath,
        setIntendedPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}

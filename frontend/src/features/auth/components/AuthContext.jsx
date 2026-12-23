import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import {
  clearStoredSession,
  getStoredSession,
  setStoredSession,
  setUnauthorizedHandler,
} from '../../../services/apiClient'
import {
  formatRadiusLabel,
  getApprovedHospitalProfile,
  getAuthMe,
  getStaffStatus,
  loginMember as apiLoginMember,
  loginStaff as apiLoginStaff,
  logoutSession as apiLogoutSession,
  registerMember as apiRegisterMember,
  toDisplayBloodGroup,
  verifyEmailOtp as apiVerifyEmailOtp,
} from '../../../services/authApi'

const AuthContext = createContext(null)

const EMPTY_DRAFT = {
  fullName: '',
  email: '',
  phone: '',
  bloodGroup: '',
  area: '',
  latitude: null,
  longitude: null,
  radius: '5 km',
  alertsEnabled: true,
  availableToDonate: false,
  donorProfileCompleted: false,
  signInAlerts: true,
  twoStepMethod: 'sms',
}

function mapProfileToDraft(profile, fallbackDraft = EMPTY_DRAFT) {
  if (!profile) return fallbackDraft
  return {
    ...fallbackDraft,
    fullName: profile.full_name ?? '',
    email: profile.email ?? '',
    phone: profile.phone ?? '',
    bloodGroup: toDisplayBloodGroup(profile.blood_group),
    area: profile.area_name ?? '',
    latitude: profile.latitude ?? null,
    longitude: profile.longitude ?? null,
    radius: formatRadiusLabel(profile.alert_radius_km),
    alertsEnabled: profile.alerts_enabled ?? true,
    availableToDonate: profile.available_to_donate ?? false,
    donorProfileCompleted: profile.donor_profile_completed ?? false,
    signInAlerts: profile.sign_in_alerts ?? true,
    twoStepMethod: profile.two_step_method ?? 'sms',
  }
}

export function AuthProvider({ children }) {
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [user, setUser] = useState(null)
  const [staffContext, setStaffContext] = useState(null)
  const [hospital, setHospital] = useState(null)
  const [isSignedIn, setIsSignedIn] = useState(false)
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredSession()))
  const [intendedPath, setIntendedPath] = useState('/dashboard')

  const updateDraft = useCallback(
    (patch) => setDraft((prev) => ({ ...prev, ...patch })),
    []
  )

  const resetAuthState = useCallback(() => {
    setUser(null)
    setStaffContext(null)
    setHospital(null)
    setIsSignedIn(false)
    setDraft(EMPTY_DRAFT)
  }, [])

  const applyProfile = useCallback((profile) => {
    if (!profile) return
    setUser(profile)
    setDraft((prev) => mapProfileToDraft(profile, prev))
    setIsSignedIn(true)
  }, [])

  const hydrateSession = useCallback(
    async (tokenOverride) => {
      const token = tokenOverride || getStoredSession()?.accessToken
      if (!token) {
        resetAuthState()
        setAuthLoading(false)
        return null
      }

      try {
        const me = await getAuthMe(token)
        applyProfile(me.user)

        let resolvedStaffCtx = me.staff_context ?? null
        let resolvedHospital = null

        const isStaffRole =
          me.user?.role === 'hospital_staff' || me.user?.role === 'hospital_admin'

        if (isStaffRole && me.staff_context?.approval_status === 'approved') {
          try {
            const hospProfile = await getApprovedHospitalProfile(token)
            resolvedStaffCtx = hospProfile.membership ?? resolvedStaffCtx
            resolvedHospital = hospProfile.hospital ?? null
          } catch {
            // Keep basic staff_context from /auth/me if /hospital/me fails
          }
        } else if (isStaffRole) {
          try {
            resolvedStaffCtx = await getStaffStatus(token)
          } catch {
            // Ignore non-critical status enrichment failure
          }
        }

        setStaffContext(resolvedStaffCtx)
        setHospital(resolvedHospital)
        return {
          user: me.user,
          staffContext: resolvedStaffCtx,
          hospital: resolvedHospital,
        }
      } catch {
        clearStoredSession()
        resetAuthState()
        return null
      } finally {
        setAuthLoading(false)
      }
    },
    [applyProfile, resetAuthState]
  )

  useEffect(() => {
    setUnauthorizedHandler(() => {
      resetAuthState()
      setAuthLoading(false)
    })

    if (getStoredSession()) {
      hydrateSession()
    } else {
      setAuthLoading(false)
    }

    return () => setUnauthorizedHandler(null)
  }, [hydrateSession, resetAuthState])

  const registerMember = useCallback(
    async (payload) => {
      const res = await apiRegisterMember(payload)
      if (res.user) {
        setDraft((prev) => mapProfileToDraft(res.user, prev))
      }
      if (res.session?.access_token) {
        setStoredSession(res.session)
        await hydrateSession(res.session.access_token)
      } else {
        clearStoredSession()
        setUser(res.user ?? null)
        setIsSignedIn(false)
      }
      return res
    },
    [hydrateSession]
  )

  const verifyEmail = useCallback(
    async (payload) => {
      const res = await apiVerifyEmailOtp(payload)
      if (res.session?.access_token) {
        setStoredSession(res.session)
        await hydrateSession(res.session.access_token)
      } else if (res.user) {
        setDraft((prev) => mapProfileToDraft(res.user, prev))
      }
      return res
    },
    [hydrateSession]
  )

  const loginMember = useCallback(
    async (payload) => {
      const res = await apiLoginMember(payload)
      if (res.session?.access_token) {
        setStoredSession(res.session)
        await hydrateSession(res.session.access_token)
      }
      return res
    },
    [hydrateSession]
  )

  const loginStaff = useCallback(
    async (payload) => {
      const res = await apiLoginStaff(payload)
      if (res.session?.access_token) {
        setStoredSession(res.session)
        await hydrateSession(res.session.access_token)
      }
      return res
    },
    [hydrateSession]
  )

  const logout = useCallback(
    async ({ scope = 'local' } = {}) => {
      const session = getStoredSession()
      if (session?.accessToken) {
        try {
          await apiLogoutSession({ scope })
        } catch {
          // Always clear local session even if server token was already expired/revoked
        }
      }
      if (scope !== 'others') {
        clearStoredSession()
        resetAuthState()
      }
    },
    [resetAuthState]
  )

  const isApprovedStaff = Boolean(
    user &&
      user.is_active &&
      (user.role === 'hospital_staff' || user.role === 'hospital_admin') &&
      staffContext?.approval_status === 'approved'
  )

  return (
    <AuthContext.Provider
      value={{
        draft,
        updateDraft,
        user,
        staffContext,
        hospital,
        isSignedIn,
        setIsSignedIn,
        isApprovedStaff,
        authLoading,
        intendedPath,
        setIntendedPath,
        applyProfile,
        hydrateSession,
        registerMember,
        verifyEmail,
        loginMember,
        loginStaff,
        logout,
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

import { Suspense, lazy, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import Navbar from './components/layout/Navbar'
import PageTransition from './components/common/PageTransition'
import { AuthProvider } from './features/auth/components/AuthContext'
import LandingPage from './features/public/pages/LandingPage'
import MemberLayout from './features/member/components/MemberLayout'
import HospitalLayout from './features/hospital/components/HospitalLayout'

// Lazy-loaded feature pages for fast initial landing page load
const FindDonorsPage = lazy(() => import('./features/public/pages/FindDonorsPage'))
const NearbyRequestsPage = lazy(() => import('./features/public/pages/NearbyRequestsPage'))
const RequestMapPage = lazy(() => import('./features/public/pages/RequestMapPage'))
const RequestDetailPage = lazy(() => import('./features/public/pages/RequestDetailPage'))
const HowItWorksPage = lazy(() => import('./features/public/pages/HowItWorksPage'))
const AboutPage = lazy(() => import('./features/public/pages/AboutPage'))
const PrivacyPage = lazy(() => import('./features/public/pages/PrivacyPage'))
const SupportPage = lazy(() => import('./features/public/pages/SupportPage'))
const GuidesStatesPage = lazy(() => import('./features/public/pages/GuidesStatesPage'))

const SignInPage = lazy(() => import('./features/auth/pages/SignInPage'))
const RegisterPage = lazy(() => import('./features/auth/pages/RegisterPage'))
const PasswordResetPage = lazy(() => import('./features/auth/pages/PasswordResetPage'))
const OnboardingPage = lazy(() => import('./features/auth/pages/OnboardingPage'))
const StaffSignInPage = lazy(() => import('./features/auth/pages/StaffSignInPage'))
const AuthGatePage = lazy(() => import('./features/auth/pages/AuthGatePage'))

const AccountSecurityPage = lazy(() => import('./features/settings/pages/AccountSecurityPage'))
const ChangePasswordPage = lazy(() => import('./features/settings/pages/ChangePasswordPage'))
const VerifyContactPage = lazy(() => import('./features/settings/pages/VerifyContactPage'))
const SessionsPage = lazy(() => import('./features/settings/pages/SessionsPage'))
const SignOutPage = lazy(() => import('./features/settings/pages/SignOutPage'))

const MemberDashboardPage = lazy(() => import('./features/member/pages/MemberDashboardPage'))
const ExplorePage = lazy(() => import('./features/member/pages/ExplorePage'))
const MyRequestsPage = lazy(() => import('./features/member/pages/MyRequestsPage'))
const MyDonationsPage = lazy(() => import('./features/member/pages/MyDonationsPage'))
const MessagesPage = lazy(() => import('./features/member/pages/MessagesPage'))
const NotificationsPage = lazy(() => import('./features/member/pages/NotificationsPage'))
const AvailabilityPage = lazy(() => import('./features/member/pages/AvailabilityPage'))
const ProfilePage = lazy(() => import('./features/member/pages/ProfilePage'))
const SettingsPage = lazy(() => import('./features/member/pages/SettingsPage'))

const RequestBloodPage = lazy(() => import('./features/requester/pages/RequestBloodPage'))
const DonorResponsePage = lazy(() => import('./features/donor/pages/DonorResponsePage'))

const HospitalOverviewPage = lazy(() => import('./features/hospital/pages/HospitalOverviewPage'))
const VerificationQueuePage = lazy(() => import('./features/hospital/pages/VerificationQueuePage'))
const HospitalRequestsPage = lazy(() => import('./features/hospital/pages/HospitalRequestsPage'))
const DonorsDirectoryPage = lazy(() => import('./features/hospital/pages/HospitalSections').then((m) => ({ default: m.DonorsDirectoryPage })))
const HospitalsListPage = lazy(() => import('./features/hospital/pages/HospitalSections').then((m) => ({ default: m.HospitalsListPage })))
const HospitalAlertsPage = lazy(() => import('./features/hospital/pages/HospitalSections').then((m) => ({ default: m.HospitalAlertsPage })))
const StaffAccessPage = lazy(() => import('./features/hospital/pages/HospitalSections').then((m) => ({ default: m.StaffAccessPage })))
const HospitalAnalyticsPage = lazy(() => import('./features/hospital/pages/HospitalSections').then((m) => ({ default: m.HospitalAnalyticsPage })))
const AuditLogPage = lazy(() => import('./features/hospital/pages/HospitalSections').then((m) => ({ default: m.AuditLogPage })))
const HospitalSettingsPage = lazy(() => import('./features/hospital/pages/HospitalSections').then((m) => ({ default: m.HospitalSettingsPage })))
const CoordinationPage = lazy(() => import('./features/coordination/pages/CoordinationPage'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])
  return null
}

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center bg-white text-[15px] font-medium text-muted">
      Loading…
    </div>
  )
}

function AppShell() {
  const location = useLocation()
  const [notice, setNotice] = useState(null)

  const isMember = location.pathname.startsWith('/dashboard')
  const isHospital = location.pathname.startsWith('/hospital')
  const hidePublicNavbar = isMember || isHospital

  // Keep nested layout shells mounted across child tab changes
  const transitionKey = isMember
    ? 'member-shell'
    : isHospital
      ? 'hospital-shell'
      : location.pathname

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(null), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-ink">
      <ScrollToTop />
      {!hidePublicNavbar && <Navbar />}

      <main>
        <Suspense fallback={<RouteFallback />}>
          <AnimatePresence mode="wait" initial={false}>
            <Routes location={location} key={transitionKey}>
              {/* Phase 1 — Public site (P01–P13, F01–F07) */}
              <Route path="/" element={<PageTransition stickySafe><LandingPage onActionNotice={setNotice} /></PageTransition>} />
              <Route path="/donors" element={<PageTransition><FindDonorsPage onActionNotice={setNotice} /></PageTransition>} />
              <Route path="/requests" element={<PageTransition><NearbyRequestsPage /></PageTransition>} />
              <Route path="/map" element={<PageTransition><RequestMapPage /></PageTransition>} />
              <Route path="/requests/:requestId" element={<PageTransition><RequestDetailPage onActionNotice={setNotice} /></PageTransition>} />
              <Route path="/how-it-works" element={<PageTransition><HowItWorksPage /></PageTransition>} />
              <Route path="/about" element={<PageTransition><AboutPage /></PageTransition>} />
              <Route path="/privacy" element={<PageTransition><PrivacyPage /></PageTransition>} />
              <Route path="/support" element={<PageTransition><SupportPage /></PageTransition>} />
              <Route path="/states" element={<PageTransition><GuidesStatesPage /></PageTransition>} />

              {/* Phase 2 — Auth & Onboarding (A01–A11, S00) */}
              <Route path="/sign-in" element={<PageTransition><SignInPage onActionNotice={setNotice} /></PageTransition>} />
              <Route path="/register" element={<PageTransition><RegisterPage /></PageTransition>} />
              <Route path="/forgot-password" element={<PageTransition><PasswordResetPage onActionNotice={setNotice} /></PageTransition>} />
              <Route path="/onboarding/:step" element={<PageTransition><OnboardingPage onActionNotice={setNotice} /></PageTransition>} />
              <Route path="/staff-sign-in" element={<PageTransition><StaffSignInPage onActionNotice={setNotice} /></PageTransition>} />

              {/* Phase 3 — Auth gates (G01–G02) & Security (K02, K07–K12) */}
              <Route path="/continue/request" element={<PageTransition><AuthGatePage mode="request" /></PageTransition>} />
              <Route path="/continue/donation" element={<PageTransition><AuthGatePage mode="donation" /></PageTransition>} />
              <Route path="/settings/security" element={<PageTransition><AccountSecurityPage /></PageTransition>} />
              <Route path="/settings/password" element={<PageTransition><ChangePasswordPage onActionNotice={setNotice} /></PageTransition>} />
              <Route path="/settings/verify-contact" element={<PageTransition><VerifyContactPage onActionNotice={setNotice} /></PageTransition>} />
              <Route path="/settings/sessions" element={<PageTransition><SessionsPage /></PageTransition>} />
              <Route path="/settings/sign-out" element={<PageTransition><SignOutPage onActionNotice={setNotice} /></PageTransition>} />

              {/* Phase 4, 5, 6 — Member Portal (persistent sidebar, only inner <Outlet /> changes) */}
              <Route path="/dashboard" element={<MemberLayout />}>
                <Route index element={<MemberDashboardPage />} />
                <Route path="explore" element={<ExplorePage onActionNotice={setNotice} />} />
                <Route path="requests" element={<MyRequestsPage />} />
                <Route path="donations" element={<MyDonationsPage />} />
                <Route path="messages" element={<MessagesPage onActionNotice={setNotice} />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="availability" element={<AvailabilityPage onActionNotice={setNotice} />} />
                <Route path="profile" element={<ProfilePage onActionNotice={setNotice} />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="request/new" element={<RequestBloodPage onActionNotice={setNotice} />} />
                <Route path="donate/:requestId" element={<DonorResponsePage onActionNotice={setNotice} />} />
              </Route>

              {/* Phase 7, 8 — Hospital Portal & Coordination Ops (persistent sidebar, only inner <Outlet /> changes) */}
              <Route path="/hospital" element={<HospitalLayout />}>
                <Route index element={<HospitalOverviewPage />} />
                <Route path="queue" element={<VerificationQueuePage onActionNotice={setNotice} />} />
                <Route path="coordination" element={<CoordinationPage onActionNotice={setNotice} />} />
                <Route path="requests" element={<HospitalRequestsPage />} />
                <Route path="donors" element={<DonorsDirectoryPage onActionNotice={setNotice} />} />
                <Route path="hospitals" element={<HospitalsListPage />} />
                <Route path="alerts" element={<HospitalAlertsPage />} />
                <Route path="staff" element={<StaffAccessPage onActionNotice={setNotice} />} />
                <Route path="analytics" element={<HospitalAnalyticsPage />} />
                <Route path="audit" element={<AuditLogPage />} />
                <Route path="settings" element={<HospitalSettingsPage onActionNotice={setNotice} />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AnimatePresence>
        </Suspense>
      </main>

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2.5rem)] max-w-md -translate-x-1/2 rounded-[10px] border border-border bg-ink px-4 py-3 text-center text-[14px] font-medium text-white shadow-lg"
          >
            {notice}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  )
}

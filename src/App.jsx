import AdminAttendance from './admin/Attendance'
import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate, useLocation } from "react-router"
import toast from "react-hot-toast"
import { useRouteMotion } from "./utils/useRouteMotion"
import SignInDoor from "./components/SignInDoor"
import { measureEntrance } from "./utils/signInMotion"
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute"
import SignupPage from "./pages/SignupPage";
import Homepage from "./pages/Homepage";
import SignInPage from "./pages/SigninPage";
import Dashboard from "./pages/Dashboard";
import ClassroomsPage from "./pages/ClassroomsPage";
import ClassroomDetailsPage from "./pages/ClassroomDetailsPage";
import BookClassroomPage from "./pages/BookClassroomPage";
import MyBookingsPage from "./pages/MyBookingsPage";
import NotFoundPage from "./pages/NotFoundPage";
import MyAttendancePage from "./pages/MyAttendancePage"
import AttendancePage from "./pages/AttendancePage"
import CheckInPage from "./pages/CheckInPage"
import SessionAttendancePage from "./pages/SessionAttendancePage"
import ClassChatPage from "./pages/ClassChatPage"
import NotificationsPage from "./pages/NotificationsPage"
import MyClassesPage from "./pages/MyClassesPage"
import Loading from "./components/Loading"
import { getUserFromToken, logout } from "./services/authService"
import { fetchMyNotifications } from "./services/notificationService"
import { NOTIFICATION_REFRESH_MS, refreshWhenVisible } from "./utils/requestControl"

const ManageClassroomsPage = lazy(() => import("./pages/ManageClassroomsPage"))
const ManageUsersPage = lazy(() => import("./pages/ManageUsersPage"))
const ManageClassesPage = lazy(() => import("./pages/ManageClassesPage"))
const BookingApprovalsPage = lazy(() => import("./pages/BookingApprovalsPage"))
const ClassroomQrPage = lazy(() => import("./pages/ClassroomQrPage"))
const ClassPage = lazy(() => import("./pages/ClassPage"))
const VideoRoomPage = lazy(() => import("./pages/VideoRoomPage"))
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"))

function App() {
  useRouteMotion()
  const [user, setUser] = useState(getUserFromToken)
  const [entrance, setEntrance] = useState(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const navigate = useNavigate()
  const location = useLocation()
  const isStudent = user?.role === "student"

  useEffect(() => {
    if (!user) return
    const notifications = refreshWhenVisible(fetchMyNotifications, {
      interval: NOTIFICATION_REFRESH_MS,
      onData: (data) => setUnreadCount(data.unreadCount),
    })
    window.addEventListener("notifications-changed", notifications.refresh)
    return () => {
      window.removeEventListener("notifications-changed", notifications.refresh)
      notifications.stop()
    }
  }, [user])

  useEffect(() => {
    if (!user?.exp) return

    const timer = setTimeout(() => {
      logout()
      setEntrance(null)
      setUser(null)
      setUnreadCount(0)
      navigate("/sign-in", { replace: true })
      toast.error("Your session has expired. Sign in to continue.", { id: "expired" })
    }, user.exp * 1000 - Date.now())

    return () => clearTimeout(timer)
  }, [user, navigate])

  function finishSignIn(account) {
    setUser(account)
    setEntrance(null)
    try { sessionStorage.setItem("qa-entered", "yes") } catch { /* Storage can be disabled. */ }
  }

  function handleSignIn(account, aside) {
    const scene = measureEntrance(aside)
    if (scene) setEntrance({ account, ...scene })
    else finishSignIn(account)
  }

  function handleLogout() {
    logout();
    toast.dismiss()
    navigate("/sign-in", { replace: true, state: { signedOut: true } })
    setEntrance(null);
    setUser(null);
    setUnreadCount(0);
  }

  return (
    <div data-role={user?.role} className={user ? "app-shell app-shell--auth" : "app-shell"} inert={!!entrance}>
      {entrance && (
        <SignInDoor
          entrance={entrance}
          onEnter={() => setUser(entrance.account)}
          onFinish={() => finishSignIn(entrance.account)}
        />
      )}
      <Navbar unreadCount={unreadCount} user={user} handleLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<Homepage user={user} />} />
        <Route path="/sign-up" element={user ? <Navigate to="/dashboard" /> : <SignupPage />} />
        <Route path="/sign-in" element={user ? <Navigate to={location.state?.from || "/"} replace /> : <SignInPage onSignIn={handleSignIn} />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute user={user}>
              <Dashboard unreadCount={unreadCount} user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute user={user}>
              <NotificationsPage user={user} unreadCount={unreadCount} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/classes"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor"]}>
              <MyClassesPage user={user} />
            </ProtectedRoute>
          }
        />
        <Route path="/classrooms" element={isStudent ? <Navigate to="/dashboard" replace /> : <ClassroomsPage user={user} />} />
        <Route path="/classrooms/:id" element={isStudent ? <Navigate to="/dashboard" replace /> : <ClassroomDetailsPage user={user} />} />
        <Route
          path="/classrooms/:id/book"
          element={
            <ProtectedRoute user={user} allowedRoles={["instructor"]}>
              <BookClassroomPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute user={user} allowedRoles={["instructor"]}>
              <MyBookingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
        <Route
          path="/admin/classrooms"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <Suspense fallback={<Loading />}><ManageClassroomsPage /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/classrooms/:classroomId/qr"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <Suspense fallback={<Loading />}><ClassroomQrPage /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/attendance/session/:bookingId"
          element={
            <ProtectedRoute user={user} allowedRoles={["instructor", "admin"]}>
              <SessionAttendancePage user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/check-in"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor"]}>
              <CheckInPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <Suspense fallback={<Loading />}><AnalyticsPage /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <Suspense fallback={<Loading />}><ManageUsersPage user={user} /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/classes"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <Suspense fallback={<Loading />}><ManageClassesPage /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/bookings"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <Suspense fallback={<Loading />}><BookingApprovalsPage /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/attendance/me"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor"]}>
              <MyAttendancePage user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/class-chat/:bookingId"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor", "admin"]}>
              <ClassChatPage key={location.pathname} user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/classes/:classId"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor"]}>
              <Suspense fallback={<Loading />}><ClassPage key={location.pathname} user={user} /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="/calls" element={<Navigate to="/classes" replace />} />
        <Route
          path="/calls/:roomId"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor"]}>
              <Suspense fallback={<Loading />}><VideoRoomPage key={location.pathname} user={user} /></Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/attendance"
          element={
            <ProtectedRoute user={user} allowedRoles={["instructor", "admin"]}>
              {user?.role === 'admin' ? <AdminAttendance /> : <AttendancePage user={user} />}
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  );
}

export default App;

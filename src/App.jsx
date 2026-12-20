import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate, useLocation } from "react-router"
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
import ManageClassroomsPage from "./pages/ManageClassroomsPage";
import ManageUsersPage from "./pages/ManageUsersPage"
import BookingApprovalsPage from "./pages/BookingApprovalsPage"
import MyAttendancePage from "./pages/MyAttendancePage"
import AttendancePage from "./pages/AttendancePage"
import ClassroomQrPage from "./pages/ClassroomQrPage"
import CheckInPage from "./pages/CheckInPage"
import SessionAttendancePage from "./pages/SessionAttendancePage"
import VideoCallsPage from "./pages/VideoCallsPage"
import VideoRoomPage from "./pages/VideoRoomPage"
import ClassChatPage from "./pages/ClassChatPage"
import NotificationsPage from "./pages/NotificationsPage"
import AnalyticsPage from "./pages/AnalyticsPage"
import { getUserFromToken, logout } from "./services/authService"

function App() {
  const [user, setUser] = useState(getUserFromToken)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (!user?.exp) return

    const timer = setTimeout(() => {
      logout()
      setUser(null)
      navigate("/sign-in")
    }, user.exp * 1000 - Date.now())

    return () => clearTimeout(timer)
  }, [user, navigate])

  function handleLogout() {
    logout();
    setUser(null);
  }

  return (
    <div className={user ? "app-shell app-shell--auth" : "app-shell"}>
      <Navbar user={user} handleLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<Homepage />} />
        <Route path="/sign-up" element={user ? <Navigate to="/dashboard" /> : <SignupPage />} />
        <Route path="/sign-in" element={user ? <Navigate to={location.state?.from || "/dashboard"} /> : <SignInPage setUser={setUser} />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute user={user}>
              <Dashboard user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute user={user}>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/classrooms" element={<ClassroomsPage />} />
        <Route path="/classrooms/:id" element={<ClassroomDetailsPage user={user} />} />
        <Route
          path="/classrooms/:id/book"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor"]}>
              <BookClassroomPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor"]}>
              <MyBookingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
        <Route
          path="/admin/classrooms"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <ManageClassroomsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/classrooms/:classroomId/qr"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <ClassroomQrPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/attendance/session/:bookingId"
          element={
            <ProtectedRoute user={user} allowedRoles={["instructor", "admin"]}>
              <SessionAttendancePage />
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
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <ManageUsersPage user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/bookings"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <BookingApprovalsPage />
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
          path="/calls"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor"]}>
              <VideoCallsPage user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/calls/:roomId"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor"]}>
              <VideoRoomPage user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/attendance"
          element={
            <ProtectedRoute user={user} allowedRoles={["instructor", "admin"]}>
              <AttendancePage user={user} />
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  );
}

export default App;

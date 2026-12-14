import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router"
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute"
import SignupPage from "./pages/SignupPage";
import Homepage from "./pages/Homepage";
import SignInPage from "./pages/SigninPage";
import Dashboard from "./pages/Dashboard";
import ClassroomsPage from "./pages/ClassroomsPage";
import ClassroomDetailsPage from "./pages/ClassroomDetailsPage";
import ManageClassroomsPage from "./pages/ManageClassroomsPage";
import ManageUsersPage from "./pages/ManageUsersPage"
import MyAttendancePage from "./pages/MyAttendancePage"
import AttendancePage from "./pages/AttendancePage"
import { getUserFromToken, logout } from "./services/authService"

function App() {
  const [user, setUser] = useState(getUserFromToken)
  const navigate = useNavigate()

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
    <div>
      <Navbar user={user} handleLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<Homepage />} />
        <Route path="/sign-up" element={user ? <Navigate to="/dashboard" /> : <SignupPage />} />
        <Route path="/sign-in" element={user ? <Navigate to="/dashboard" /> : <SignInPage setUser={setUser} />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute user={user}>
              <Dashboard user={user} />
            </ProtectedRoute>
          }
        />
        <Route path="/classrooms" element={<ClassroomsPage />} />
        <Route path="/classrooms/:id" element={<ClassroomDetailsPage user={user} />} />
        <Route
          path="/admin/classrooms"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <ManageClassroomsPage />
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
          path="/attendance/me"
          element={
            <ProtectedRoute user={user} allowedRoles={["student", "instructor"]}>
              <MyAttendancePage />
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
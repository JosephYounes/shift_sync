import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { RequireAuth } from "./components/RequireAuth";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import MyShifts from "./pages/MyShifts";
import OpenShifts from "./pages/OpenShifts";
import AllShifts from "./pages/AllShifts";
import Approvals from "./pages/Approvals";

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main>{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/dashboard" element={<RequireAuth><Layout><Dashboard /></Layout></RequireAuth>} />
          <Route path="/my-shifts" element={<RequireAuth role="worker"><Layout><MyShifts /></Layout></RequireAuth>} />
          <Route path="/open-shifts" element={<RequireAuth role="worker"><Layout><OpenShifts /></Layout></RequireAuth>} />
          <Route path="/all-shifts" element={<RequireAuth role="manager"><Layout><AllShifts /></Layout></RequireAuth>} />
          <Route path="/approvals" element={<RequireAuth role="manager"><Layout><Approvals /></Layout></RequireAuth>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import ThemeProvider        from "./providers/ThemeProvider";
import { useTheme }         from "./providers/themeContext";
import { SidebarProvider }  from "./context/SidebarContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { OfflineProvider }  from "./context/OfflineContext";
import MainLayout           from "./components/layout/MainLayout";
import Login                from "./pages/Login";
import CompanyProfile       from "./pages/CompanyProfile";
import ProtectedRoute       from "./components/auth/ProtectedRoute";
import DatabaseErrorPopup   from "./components/shared/DatabaseErrorPopup";
import ToastProvider        from "./components/shared/Toast";

function RootRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-10 h-10 border-3 border-slate-700 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <CompanyProfile />;
}

function AppThemeWrapper({ children }) {
  const { theme } = useTheme();
  return (
    <div data-app="kap" data-theme={theme}>
      {children}
      <div id="app-portal-root" className="relative z-[100]" />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <ThemeProvider>
        <AppThemeWrapper>
          <AuthProvider>
            <OfflineProvider>
              <SidebarProvider>
                <ToastProvider>
                  <DatabaseErrorPopup />
                  <Routes>
                    <Route path="/" element={<RootRoute />} />
                    <Route path="/company" element={<CompanyProfile />} />
                    <Route path="/login" element={<Login />} />
                    <Route
                      path="/*"
                      element={
                        <ProtectedRoute>
                          <MainLayout />
                        </ProtectedRoute>
                      }
                    />
                  </Routes>
                </ToastProvider>
              </SidebarProvider>
            </OfflineProvider>
          </AuthProvider>
        </AppThemeWrapper>
      </ThemeProvider>
    </Router>
  );
}
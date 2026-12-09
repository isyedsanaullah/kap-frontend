// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import ThemeProvider        from "./providers/ThemeProvider";
import { useTheme }         from "./providers/themeContext";
import { SidebarProvider }  from "./context/SidebarContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { OfflineProvider }  from "./context/OfflineContext";
import AppShell             from "./components/layout/AppShell";
import Login                from "./pages/Login";
import CompanyProfile       from "./pages/CompanyProfile";
import ProtectedRoute       from "./components/auth/ProtectedRoute";
import DatabaseErrorPopup   from "./components/shared/DatabaseErrorPopup";
import ToastProvider        from "./components/shared/Toast";
import { FullPageLoader }   from "./components/shared/Loaders";

function RootRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <FullPageLoader text="Loading KAP..." />;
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
                          <AppShell />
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

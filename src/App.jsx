// src/App.jsx
import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import ThemeProvider        from "./providers/ThemeProvider";
import { useTheme }         from "./providers/themeContext";
import { SidebarProvider }  from "./context/SidebarContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { OfflineProvider }  from "./context/OfflineContext";
import AppUpdateProvider      from "./context/AppUpdateProvider";
import AppShell             from "./components/layout/AppShell";
import Login                from "./pages/Login";
import CompanyProfile       from "./pages/CompanyProfile";
import ProtectedRoute       from "./components/auth/ProtectedRoute";
import DatabaseErrorPopup   from "./components/shared/DatabaseErrorPopup";
import ShopSuspendedOverlay from "./components/shared/ShopSuspendedOverlay";
import ToastProvider        from "./components/shared/Toast";
import { FullPageLoader }   from "./components/shared/Loaders";
import { API_URL, BRAND_MODE } from "./config";

function RootRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <FullPageLoader text={BRAND_MODE === "generic" ? "Loading..." : "Loading KAP..."} />;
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
  useEffect(() => {
    if (BRAND_MODE !== "generic") return;
    let active = true;
    axios
      .get(`${API_URL}/profile/company/public`)
      .then((res) => {
        if (!active || !res.data) return;
        if (res.data.companyName) {
          document.title = res.data.companyName;
        }
        if (res.data.logo) {
          const icon = document.querySelector('link[rel="icon"]');
          if (icon) icon.setAttribute("href", res.data.logo);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <Router>
      <ThemeProvider>
        <AppThemeWrapper>
          <AuthProvider>
            <AppUpdateProvider>
              <OfflineProvider>
                <SidebarProvider>
                  <ToastProvider>
                    <DatabaseErrorPopup />
                    <ShopSuspendedOverlay />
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
            </AppUpdateProvider>
          </AuthProvider>
        </AppThemeWrapper>
      </ThemeProvider>
    </Router>
  );
}

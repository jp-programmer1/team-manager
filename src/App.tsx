import { useContext } from "react";
import {
  AuthProvider,
  AuthContext,
  type AuthContextType,
} from "./context/auth-context";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { DashboardPage } from "./pages/dashboard-page";
import { GitLabCallback } from "./components/auth/GitLabCallback";
import { RoomPage } from "./pages/poker-planning/room-page";
import { LoginPage } from "./pages/login-page";
import { DiffPage } from "./pages/diff/diff-page";
import { UrlParserPage } from "./pages/url-parser/url-parser-page";
import { LoadingScreen } from "./components/shell/full-screen";
import { Toaster } from "./patio-ui/react";

// Componente de ruta protegida
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const App = () => {
  return (
    <AuthProvider>
      <Router>
        <Toaster />
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/auth/gitlab/callback" element={<GitLabCallback />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/room/:roomId"
            element={
              <ProtectedRoute>
                <RoomPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/diff/:roomId"
            element={
              <ProtectedRoute>
                <DiffPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/url"
            element={
              <ProtectedRoute>
                <UrlParserPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context as AuthContextType;
}

export default App;

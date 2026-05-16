import { Routes, Route, Navigate } from "react-router-dom";
import { useIsAuthenticated, useMsal } from "@azure/msal-react";
import Login from "./Login";
import Messages from "./messages";
import Tickets from "./ticket"
import Notifications from "./notifications";
import CalendarPage from "./calendar";
import OnboardingPreview from "./onboardingPreview";
import GroupAssigns from "./groupAssigns";
import Dashboard from "./dashboard";

function App() {
  const { instance, accounts } = useMsal();
  const isAuthenticated = useIsAuthenticated();

  if (!instance.getActiveAccount() && accounts.length > 0) {
    instance.setActiveAccount(accounts[0]);
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/messages" /> : <Login />}/>
      <Route path="/messages"element={isAuthenticated ? <Messages /> : <Navigate to="/login" replace />}/>
      <Route path ="/tickets" element={isAuthenticated ? <Tickets/> : <Navigate to="/login" replace/>}/>
      <Route path="*" element={<Navigate to="/login" />} />
      <Route
      path="/notifications"
      element={
        isAuthenticated
        ? <Notifications />
        : <Navigate to="/login" replace />
      }
      />
      <Route
        path="/calendar"
        element={
          isAuthenticated
          ? <CalendarPage />
          : <Navigate to="/login" replace />}/>
      <Route
        path="/group-assigns"
        element={isAuthenticated ? <GroupAssigns /> : <Navigate to="/login" replace />}/>
      

      <Route
        path="/onboarding-preview/:ticketId"
        element={isAuthenticated ? <OnboardingPreview /> : <Navigate to="/login" replace />}
      />

      <Route
        path="/dashboard"
        element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/tickets/:ticketId"
        element={isAuthenticated ? <Tickets /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}

export default App;

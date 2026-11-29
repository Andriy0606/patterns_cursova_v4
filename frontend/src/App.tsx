import { Route, Routes } from "react-router-dom";
import { RequireSession, SessionProvider } from "./lib/session.tsx";
import ChangePasswordPage from "./pages/change-password/ChangePasswordPage.tsx";
import HomePage from "./pages/home/HomePage.tsx";
import LoginPage from "./pages/login/LoginPage.tsx";
import ProgramDetailsPage from "./pages/program-details/ProgramDetailsPage.tsx";
import ProgramsLibraryPage from "./pages/programs-library/ProgramsLibraryPage.tsx";
import ProgramsNewPage from "./pages/programs-new/ProgramsNewPage.tsx";
import RegisterPage from "./pages/register/RegisterPage.tsx";

export default function App() {
  return (
    <SessionProvider>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route
          path="/home"
          element={
            <RequireSession>
              <HomePage />
            </RequireSession>
          }
        />
        <Route
          path="/programs/new"
          element={
            <RequireSession>
              <ProgramsNewPage />
            </RequireSession>
          }
        />
        <Route
          path="/programs/library"
          element={
            <RequireSession>
              <ProgramsLibraryPage />
            </RequireSession>
          }
        />
        <Route
          path="/programs/:id"
          element={
            <RequireSession>
              <ProgramDetailsPage />
            </RequireSession>
          }
        />
      </Routes>
    </SessionProvider>
  );
}

import { Navigate, Route, Routes } from "react-router-dom";
import { RequireSession, SessionProvider, useSession } from "./lib/session.tsx";
import AchievementsPage from "./pages/achievements/AchievementsPage.tsx";
import ChallengesPage from "./pages/challenges/ChallengesPage.tsx";
import ChangePasswordPage from "./pages/change-password/ChangePasswordPage.tsx";
import ExercisesPage from "./pages/exercises/ExercisesPage.tsx";
import FriendsPage from "./pages/friends/FriendsPage.tsx";
import HomePage from "./pages/home/HomePage.tsx";
import LibraryNewPage from "./pages/library-new/LibraryNewPage.tsx";
import LoginPage from "./pages/login/LoginPage.tsx";
import ProgramDetailsPage from "./pages/program-details/ProgramDetailsPage.tsx";
import ProgramsLibraryPage from "./pages/programs-library/ProgramsLibraryPage.tsx";
import ProgramsNewPage from "./pages/programs-new/ProgramsNewPage.tsx";
import RegisterPage from "./pages/register/RegisterPage.tsx";
import ReportsPage from "./pages/reports/ReportsPage.tsx";

function HomeByRole() {
  const { user } = useSession();
  if (user?.role === "admin") {
    return <ReportsPage />;
  }
  return <HomePage />;
}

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
              <HomeByRole />
            </RequireSession>
          }
        />
        <Route path="/reports" element={<Navigate to="/home" replace />} />
        <Route
          path="/achievements"
          element={
            <RequireSession>
              <AchievementsPage />
            </RequireSession>
          }
        />
        <Route
          path="/friends"
          element={
            <RequireSession>
              <FriendsPage />
            </RequireSession>
          }
        />
        <Route
          path="/challenges"
          element={
            <RequireSession>
              <ChallengesPage />
            </RequireSession>
          }
        />
        <Route
          path="/exercises"
          element={
            <RequireSession>
              <ExercisesPage />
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
          path="/programs/library/new"
          element={
            <RequireSession>
              <LibraryNewPage />
            </RequireSession>
          }
        />
        <Route
          path="/programs/library/:id/edit"
          element={
            <RequireSession>
              <LibraryNewPage />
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

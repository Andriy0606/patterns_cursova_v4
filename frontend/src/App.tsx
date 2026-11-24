import { Route, Routes } from "react-router-dom";
import ChangePasswordPage from "./pages/change-password/ChangePasswordPage.tsx";
import LoginPage from "./pages/login/LoginPage.tsx";
import RegisterPage from "./pages/register/RegisterPage.tsx";
import HomePage from "./pages/home/HomePage.tsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route path="/home" element={<HomePage />} />
    </Routes>
  );
}

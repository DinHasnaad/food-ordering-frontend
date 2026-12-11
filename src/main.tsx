import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { AuthProvider } from "./context/AuthContext";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* AuthProvider around App = every page and the Navbar can use useAuth() */}
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext"; // NEW (#6)

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* AuthProvider around App = every page and the Navbar can use useAuth() */}
    <AuthProvider>
      {/* NEW (#6): CartProvider goes INSIDE AuthProvider, because the cart needs to know who is logged in */}
      <CartProvider>
        <App />
      </CartProvider>
    </AuthProvider>
  </StrictMode>,
);

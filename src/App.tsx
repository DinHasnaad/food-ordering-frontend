// App.tsx
// The app's "map": which page shows for which web address.

import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import MenuPage from "./pages/MenuPage";
import SignUpPage from "./pages/SignUpPage";
import LogInPage from "./pages/LogInPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage"; // NEW (#13)
import ProfilePage from "./pages/ProfilePage";
import RequireLogin from "./components/RequireLogin";
import CartPage from "./pages/CartPage"; // NEW (#6)
import CheckoutPage from "./pages/CheckoutPage"; // NEW (#7)
import MyOrdersPage from "./pages/MyOrdersPage"; // NEW (#33)
import OrderPage from "./pages/OrderPage"; // NEW (#33, #54)
import Footer from "./components/Footer"; // NEW (screenshot 01)
import AskSnackTrack from "./components/AskSnackTrack"; // NEW (RAG step R4)

function App() {
  return (
    // BrowserRouter = turns on page changes using the address bar
    <BrowserRouter>
      {/* Navbar sits OUTSIDE <Routes>, so it shows on every page */}
      <Navbar />

      {/* Routes = shows ONE page: the one whose path matches the address */}
      <Routes>
        <Route path="/" element={<HomePage />} />
        {/* :id is a placeholder, e.g. /restaurants/3 shows restaurant 3's menu */}
        <Route path="/restaurants/:id" element={<MenuPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/login" element={<LogInPage />} />
        {/* NEW (#13): forgot password (email -> code -> new password) */}
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        {/* RequireLogin: guests who open /profile are sent to Log in first */}
        <Route
          path="/profile"
          element={
            <RequireLogin>
              <ProfilePage />
            </RequireLogin>
          }
        />
        {/* NEW (#6): the cart, logged-in customers only */}
        <Route
          path="/cart"
          element={
            <RequireLogin>
              <CartPage />
            </RequireLogin>
          }
        />
        {/* NEW (#7): checkout, logged-in customers only */}
        <Route
          path="/checkout"
          element={
            <RequireLogin>
              <CheckoutPage />
            </RequireLogin>
          }
        />
        {/* NEW (#33): my orders, logged-in customers only */}
        <Route
          path="/orders"
          element={
            <RequireLogin>
              <MyOrdersPage />
            </RequireLogin>
          }
        />
        {/* NEW (#33, #54): one order with the live countdown, e.g. /orders/12 */}
        <Route
          path="/orders/:id"
          element={
            <RequireLogin>
              <OrderPage />
            </RequireLogin>
          }
        />
      </Routes>

      {/* NEW: the footer sits OUTSIDE <Routes> too, so it shows on every page */}
      <Footer />

      {/* NEW (RAG step R4): the chat button, outside <Routes> so it is on every page
          and the chat stays open when the customer moves to another page */}
      <AskSnackTrack />
    </BrowserRouter>
  );
}

export default App;

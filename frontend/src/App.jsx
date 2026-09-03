import { useState, useEffect } from "react";
import "./styles/variables.css";
import "./styles/globals.css";
import "./Components/Toast.css";
import { ThemeProvider } from "./Components/ThemeContext";
import { LanguageProvider } from "./Components/LanguageContext";
import { ToastProvider } from "./Components/ToastContext";
import { CartProvider } from "./Components/CartContext";
import LoginLayout from "./Components/LoginLayout";
import AdminDashboard from "./Components/AdminDashboard";
import MobileOffersPage from "./Components/MobileOffersPage";
import InternetOffersPage from "./Components/InternetOffersPage";
import ClientManagementPage from "./Components/ClientManagementPage";
import CreateClientPage from "./Components/CreateClientPage";
import CreateContractPage from "./Components/CreateContractPage";
import CustomerDashboard from "./Components/CustomerDashboard";
import CustomerProfile from "./Components/CustomerProfile";
import CustomerContracts from "./Components/CustomerContracts";
import ContractHistoryPanel from "./Components/ContractHistoryPanel";

// ---------------------------------------------------------------------------
// Auth Guard — wraps protected pages according to required role.
// ---------------------------------------------------------------------------
function RequireAuth({ path, children }) {
  const loginId = sessionStorage.getItem("loginId");
  const role    = sessionStorage.getItem("role");

  const isCustomerRoute = path.startsWith("/customer");
  const isClientRole    = role === "CLIENT" || role === "CUSTOMER";

  useEffect(() => {
    if (!loginId) {
      window.location.href = "/";
      return;
    }

    if (isCustomerRoute && !isClientRole && role !== "ADMIN") {
      window.location.href = "/";
      return;
    }

    if (!isCustomerRoute && role !== "ADMIN") {
      window.location.href = isClientRole ? "/customer/dashboard" : "/";
    }
  }, [loginId, role, isCustomerRoute, isClientRole]);

  if (!loginId) return null;
  if (!isCustomerRoute && role !== "ADMIN") return null;

  return children;
}

// ---------------------------------------------------------------------------
// Route table — maps URL paths to page components.
// ---------------------------------------------------------------------------
const PROTECTED_ROUTES = {
  // Admin Routes
  "/admin":                       AdminDashboard,
  "/offers/mobile":               MobileOffersPage,
  "/offers/internet":             InternetOffersPage,
  "/admin/clients":               ClientManagementPage,
  "/admin/clients/new":           CreateClientPage,
  "/admin/clients/contracts/new": CreateContractPage,
  "/admin/history":               ContractHistoryPanel,

  // Customer Routes
  "/customer":                    CustomerDashboard,
  "/customer/dashboard":          CustomerDashboard,
  "/customer/profile":            CustomerProfile,
  "/customer/contracts":          CustomerContracts,
};

// ---------------------------------------------------------------------------
// App — top-level router using the existing popstate pattern.
// ---------------------------------------------------------------------------
function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const sync = () => setCurrentPath(window.location.pathname);
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const PageComponent = PROTECTED_ROUTES[currentPath];

  return (
    <ThemeProvider>
      <LanguageProvider>
        <ToastProvider>
          <CartProvider>
            <main className="app-container">
              {PageComponent ? (
                <RequireAuth path={currentPath}>
                  <PageComponent />
                </RequireAuth>
              ) : (
                <LoginLayout />
              )}
            </main>
          </CartProvider>
        </ToastProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;

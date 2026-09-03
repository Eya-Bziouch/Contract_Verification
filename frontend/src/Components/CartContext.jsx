import { createContext, useContext, useState, useEffect, useCallback } from "react";

const CartContext = createContext(null);

const API_BASE = "http://localhost:8080";

function getAuthHeaders() {
  return {
    "Content-Type": "application/json",
  };
}

export function CartProvider({ children }) {
  // Each item: { contract, offer, client }
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading]     = useState(false);

  // ── Load pending contracts from backend on mount ────────────────────────
  // GET /api/contracts/pending now excludes dismissed contracts, so items
  // removed via the dismiss endpoint will not reappear on reload.
  const refreshCart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/contracts/pending`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) return;
      const contracts = await res.json();

      // Enrich each contract with offer + client info
      const enriched = await Promise.all(
        contracts.map(async (contract) => {
          let offer  = null;
          let client = null;
          try {
            const oRes = await fetch(`${API_BASE}/api/offers/${contract.offerId}`);
            if (oRes.ok) offer = await oRes.json();
          } catch (_) {}
          try {
            const cRes = await fetch(`${API_BASE}/api/clients/${contract.clientId}`, {
              headers: getAuthHeaders(),
            });
            if (cRes.ok) client = await cRes.json();
          } catch (_) {}
          return { contract, offer, client };
        })
      );
      setCartItems(enriched);
    } catch (_) {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  // ── Add a freshly-created pending contract to cart ──────────────────────
  const addToCart = useCallback((contract, offer, client) => {
    setCartItems((prev) => {
      const exists = prev.some((i) => i.contract.id === contract.id);
      if (exists) return prev;
      return [...prev, { contract, offer, client }];
    });
  }, []);

  // ── Dismiss from cart: calls backend PATCH /{id}/dismiss which:
  //    1. Sets contract.dismissed = true in the DB
  //    2. Writes a history entry (action: "removed_from_cart")
  //    3. Contract no longer appears in GET /pending on reload
  //
  // Only removes from local state after the backend confirms success.
  const removeFromCart = useCallback(async (contractId) => {
    const res = await fetch(`${API_BASE}/api/contracts/${contractId}/dismiss`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Erreur lors de la suppression du panier");
    }
    // Remove from local state only after backend confirms
    setCartItems((prev) => prev.filter((i) => i.contract.id !== contractId));
  }, []);

  // ── Confirm: activate the contract via API, then remove from cart ────────
  const confirmContract = useCallback(async (contractId) => {
    const res = await fetch(`${API_BASE}/api/contracts/${contractId}/activate`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Erreur lors de la confirmation");
    }
    const data = await res.json();
    setCartItems((prev) => prev.filter((i) => i.contract.id !== contractId));
    return data.contract;
  }, []);

  const pendingCount = cartItems.length;

  return (
    <CartContext.Provider value={{
      cartItems,
      pendingCount,
      loading,
      addToCart,
      removeFromCart,
      confirmContract,
      refreshCart,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

import { useState, useEffect, useCallback, useRef } from "react";
import { DashboardHeader, DashboardSidebar } from "./AdminDashboard";
import { navigate } from "../utils/navigate";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import ClientEditModal from "./ClientEditModal";
import "./ClientManagementPage.css";

const API_BASE = "http://localhost:8080";

function getAuthHeaders() {
  return {
    "Content-Type": "application/json",
  };
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function fmtDate(d, lang = "fr") {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt)) return d;
  return dt.toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US");
}

function clientName(c) {
  if (c.type === "entreprise") return c.companyName || "—";
  return [c.firstname, c.lastname].filter(Boolean).join(" ") || "—";
}

function StatusBadge({ status, t }) {
  const map = {
    pending: { label: t ? t("contractStatus.statuses.pending.label") : "Pending",  cls: "badge--pending"  },
    active:  { label: t ? t("contractStatus.statuses.active.label") : "Active",   cls: "badge--active"   },
    "annulé":{ label: t ? t("contractStatus.statuses.cancelled.label") : "Annulé", cls: "badge--annule"   },
    cancelled:{ label: t ? t("contractStatus.statuses.cancelled.label") : "Cancelled", cls: "badge--annule" },
  };
  const info = map[status] || { label: status, cls: "" };
  return <span className={`status-badge ${info.cls}`}>{info.label}</span>;
}

// ── Icons ────────────────────────────────────────────────────────────────────
function IconFilter() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  );
}
function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  );
}
function IconPlus() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
         strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  );
}
function IconTrash() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
      <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
    </svg>
  );
}
function IconEdit() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

// ── Client Card ───────────────────────────────────────────────────────────────
function ClientCard({ client, selected, onClick, onDoubleClick, onEdit, t }) {
  return (
    <div
      className={`client-card${selected ? " client-card--selected" : ""}`}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      tabIndex={0}
      role="button"
      onKeyDown={(e) => e.key === "Enter" && onClick()}
      aria-pressed={selected}
      title={t("clientManagement.doubleClickHint") || "Double-cliquez pour éditer"}
    >
      <div className="cc-top">
        <span className="cc-id">{client.id}</span>
        <div className="cc-top-right">
          <span className={`cc-type-badge ${client.type === "entreprise" ? "badge-ent" : "badge-pub"}`}>
            {client.type === "entreprise" ? t("clientManagement.entreprise") : t("clientManagement.grandPublic")}
          </span>
          <button
            type="button"
            className="cc-edit-btn"
            title={t("clientManagement.btnEdit") || "Éditer"}
            onClick={(e) => {
              e.stopPropagation();
              onEdit && onEdit(client);
            }}
            aria-label={t("clientManagement.btnEdit") || "Éditer"}
          >
            <IconEdit />
          </button>
        </div>
      </div>
      <div className="cc-name">{clientName(client)}</div>
      <div className="cc-email">{client.email}</div>
    </div>
  );
}

// ── Confirm Dialog ────────────────────────────────────────────────────────────
function ConfirmDialog({ message, onYes, onNo, yesLabel, noLabel }) {
  return (
    <div className="cm-overlay" role="dialog" aria-modal="true">
      <div className="cm-dialog">
        <p className="cm-dialog-msg">{message}</p>
        <div className="cm-dialog-actions">
          <button className="cm-btn cm-btn--ghost" onClick={onNo}>{noLabel || "Non"}</button>
          <button className="cm-btn cm-btn--danger" onClick={onYes}>{yesLabel || "Oui"}</button>
        </div>
      </div>
    </div>
  );
}

// ── Contracts Table ───────────────────────────────────────────────────────────
function ContractsTable({ client, onAddContract }) {
  const [contracts, setContracts] = useState([]);
  const [offers, setOffers]       = useState({});
  const [loading, setLoading]     = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const { addToast } = useToast();
  const { t, language } = useLanguage();
  const clickTimers = useRef({});

  const loadContracts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/contracts/client/${client.id}`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setContracts(data);
        // Fetch offer names
        const offerIds = [...new Set(data.map((c) => c.offerId).filter(Boolean))];
        const offerMap = {};
        await Promise.all(
          offerIds.map(async (id) => {
            const r = await fetch(`${API_BASE}/api/offers/${id}`);
            if (r.ok) { const o = await r.json(); offerMap[id] = o; }
          })
        );
        setOffers(offerMap);
      }
    } finally {
      setLoading(false);
    }
  }, [client.id]);

  useEffect(() => { loadContracts(); }, [loadContracts]);

  const handleRowClick = (contract) => {
    if (contract.status === "annulé" || contract.status === "cancelled") return;
    const id = contract.id;
    if (clickTimers.current[id]) {
      // Double-click
      clearTimeout(clickTimers.current[id]);
      delete clickTimers.current[id];
      setCancelTarget(contract);
    } else {
      clickTimers.current[id] = setTimeout(() => {
        delete clickTimers.current[id];
      }, 300);
    }
  };

  const handleCancelYes = async () => {
    if (!cancelTarget) return;
    try {
      const res = await fetch(`${API_BASE}/api/contracts/${cancelTarget.id}/cancel`, {
        method: "PATCH",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        addToast(t("clientManagement.toastCancelled"), "success");
        loadContracts();
      } else {
        const err = await res.json().catch(() => ({}));
        addToast(err.message || t("clientManagement.toastCancelError"), "error");
      }
    } catch {
      addToast(t("clientManagement.toastCancelError"), "error");
    } finally {
      setCancelTarget(null);
    }
  };

  if (loading) {
    return (
      <div className="ct-loading">
        <div className="cm-spinner" />
        <span>{t("common.loading")}</span>
      </div>
    );
  }

  return (
    <>
      {cancelTarget && (
        <ConfirmDialog
          message={t("clientManagement.cancelConfirmMsg", { id: cancelTarget.id })}
          onYes={handleCancelYes}
          onNo={() => setCancelTarget(null)}
          yesLabel={t("common.confirm")}
          noLabel={t("common.cancel")}
        />
      )}

      <div className="ct-wrapper">
        {contracts.length === 0 ? (
          <div className="ct-empty">
            <span className="ct-empty-icon">📄</span>
            <p>{t("clientManagement.noContracts")}</p>
          </div>
        ) : (
          <div className="ct-scroll">
            <table className="contracts-table">
              <thead>
                <tr>
                  <th>{t("clientManagement.contractFields.id")}</th>
                  <th>{t("clientManagement.contractFields.offer")}</th>
                  <th>{t("clientManagement.contractFields.status")}</th>
                  <th>{t("clientManagement.contractFields.dateStart")}</th>
                  <th>{t("clientManagement.contractFields.dateEnd")}</th>
                  <th>{t("clientManagement.fields.info")}</th>
                  <th>{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((ct) => (
                  <tr
                    key={ct.id}
                    className={`ct-row${ct.status === "annulé" || ct.status === "cancelled" ? " ct-row--annule" : ""}`}
                    onClick={() => handleRowClick(ct)}
                    title={ct.status !== "annulé" && ct.status !== "cancelled" ? t("clientManagement.btnCancelContract") : ""}
                  >
                    <td><span className="ct-code">{ct.id}</span></td>
                    <td>{offers[ct.offerId]?.name || ct.offerId || "—"}</td>
                    <td><StatusBadge status={ct.status} t={t} /></td>
                    <td>{fmtDate(ct.dateStart, language)}</td>
                    <td>{fmtDate(ct.dateEnd, language)}</td>
                    <td className="ct-resource">{ct.resourcePhysical || ct.resourceLogical || "—"}</td>
                    <td>
                      {ct.status !== "annulé" && ct.status !== "cancelled" && (
                        <button
                          className="ct-action-btn"
                          title={t("clientManagement.btnCancelContract")}
                          onClick={(e) => { e.stopPropagation(); setCancelTarget(ct); }}
                        >
                          <IconTrash />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

// ── Client Management Page ────────────────────────────────────────────────────
export default function ClientManagementPage() {
  const loginId = sessionStorage.getItem("loginId");
  const { t } = useLanguage();

  const [clientType, setClientType] = useState("grand_public");
  const [showFilters, setShowFilters] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");

  // Grand Public filters
  const [fNom,      setFNom]      = useState("");
  const [fPrenom,   setFPrenom]   = useState("");
  const [fCin,      setFCin]      = useState("");
  const [fPassport, setFPassport] = useState("");

  // Entreprise filters
  const [fCompany,    setFCompany]    = useState("");
  const [fTaxNumber,  setFTaxNumber]  = useState("");

  const [clients,         setClients]         = useState([]);
  const [selectedClient,  setSelectedClient]  = useState(null);
  const [editingClient,   setEditingClient]   = useState(null);
  const [searching,       setSearching]       = useState(false);
  const [hasSearched,     setHasSearched]     = useState(false);

  const { addToast } = useToast();

  const handleEditClient = useCallback((client) => {
    setEditingClient(client);
  }, []);

  const handleClientSaved = useCallback((updatedClient) => {
    // 1. Update the client in the local list immediately
    setClients((prev) =>
      prev.map((c) => (c.id === updatedClient.id ? { ...c, ...updatedClient } : c))
    );

    // 2. Update selectedClient if the edited client is currently selected
    setSelectedClient((prev) => {
      if (prev && prev.id === updatedClient.id) {
        return { ...prev, ...updatedClient };
      }
      return prev;
    });
  }, []);

  // ── Fetch initial list ──────────────────────────────────────────────────
  useEffect(() => {
    fetchClients({ type: clientType });
  }, []); // eslint-disable-line

  const fetchClients = useCallback(async (params = {}) => {
    setSearching(true);
    setHasSearched(true);
    try {
      const url = new URL(`${API_BASE}/api/clients/search`);
      Object.entries(params).forEach(([k, v]) => { if (v) url.searchParams.set(k, v); });
      const res = await fetch(url.toString(), { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setClients(data);
      } else {
        addToast(t("clientManagement.toastCancelError"), "error");
      }
    } catch {
      addToast(t("clientManagement.toastCancelError"), "error");
    } finally {
      setSearching(false);
    }
  }, [addToast, t]);

  // ── When type changes reset everything ──────────────────────────────────
  const handleTypeChange = (type) => {
    setClientType(type);
    setSelectedClient(null);
    setShowFilters(false);
    setQuickSearch("");
    setFNom(""); setFPrenom(""); setFCin(""); setFPassport("");
    setFCompany(""); setFTaxNumber("");
    setClients([]);
    setHasSearched(false);
    fetchClients({ type });
  };

  const handleSearch = () => {
    if (clientType === "entreprise") {
      fetchClients({ type: "entreprise", company: fCompany, taxNumber: fTaxNumber });
    } else {
      fetchClients({ type: "grand_public", nom: fNom, prenom: fPrenom, cin: fCin, passport: fPassport });
    }
  };

  const handleReset = () => {
    setFNom(""); setFPrenom(""); setFCin(""); setFPassport("");
    setFCompany(""); setFTaxNumber("");
    setQuickSearch("");
    fetchClients({ type: clientType });
  };

  // ── Quick filter by search bar (client-side) ────────────────────────────
  const filteredClients = clients.filter((c) => {
    if (!quickSearch.trim()) return true;
    const q = quickSearch.toLowerCase();
    const name = clientName(c).toLowerCase();
    return name.includes(q) || c.id.toLowerCase().includes(q) || (c.email || "").toLowerCase().includes(q);
  });

  const handleAddContract = () => {
    if (!selectedClient) return;
    sessionStorage.setItem("selectedClientId",   selectedClient.id);
    sessionStorage.setItem("selectedClientName", clientName(selectedClient));
    navigate("/admin/clients/contracts/new");
  };

  return (
    <div className="dashboard-root">
      <DashboardHeader loginId={loginId} />
      <div className="dashboard-body">
        <DashboardSidebar activeItem="clients" />

        <main className="dashboard-main cm-main">
          <div className="cm-root">
            {/* ── PART 1 : Client Search ─────────────────────────── */}
            <section className="cm-left" aria-label={t("clientManagement.title")}>
              {/* Type selector */}
              <div className="cm-type-selector">
                <label className={`cm-radio-label ${clientType === "grand_public" ? "active" : ""}`}>
                  <input type="radio" name="clientType" value="grand_public"
                    checked={clientType === "grand_public"}
                    onChange={() => handleTypeChange("grand_public")} />
                  <span>{t("clientManagement.grandPublic")}</span>
                </label>
                <label className={`cm-radio-label ${clientType === "entreprise" ? "active" : ""}`}>
                  <input type="radio" name="clientType" value="entreprise"
                    checked={clientType === "entreprise"}
                    onChange={() => handleTypeChange("entreprise")} />
                  <span>{t("clientManagement.entreprise")}</span>
                </label>
              </div>

              {/* Search bar */}
              <div className="cm-search-bar">
                <button
                  className={`cm-filter-toggle${showFilters ? " active" : ""}`}
                  onClick={() => setShowFilters((v) => !v)}
                  title={t("common.filter")}
                  aria-label={t("common.filter")}
                >
                  <IconFilter />
                </button>
                <div className="cm-search-input-wrap">
                  <IconSearch />
                  <input
                    type="text"
                    className="cm-search-input"
                    placeholder={t("clientManagement.searchPlaceholder")}
                    value={quickSearch}
                    onChange={(e) => setQuickSearch(e.target.value)}
                  />
                </div>
              </div>

              {/* Advanced filters */}
              {showFilters && (
                <div className="cm-filters-panel">
                  {clientType === "grand_public" ? (
                    <>
                      <div className="cm-filter-row">
                        <input className="cm-filter-input" placeholder={t("clientManagement.fields.lastname")} value={fNom}
                          onChange={(e) => setFNom(e.target.value)} />
                        <input className="cm-filter-input" placeholder={t("clientManagement.fields.firstname")} value={fPrenom}
                          onChange={(e) => setFPrenom(e.target.value)} />
                      </div>
                      <div className="cm-filter-row">
                        <input className="cm-filter-input" placeholder={t("clientManagement.fields.cin")} maxLength={8} value={fCin}
                          onChange={(e) => setFCin(e.target.value)} />
                        <input className="cm-filter-input" placeholder={t("clientManagement.fields.passport")} value={fPassport}
                          onChange={(e) => setFPassport(e.target.value)} />
                      </div>
                    </>
                  ) : (
                    <div className="cm-filter-row">
                      <input className="cm-filter-input" placeholder={t("clientManagement.fields.companyName")} value={fCompany}
                        onChange={(e) => setFCompany(e.target.value)} />
                      <input className="cm-filter-input" placeholder={t("clientManagement.fields.taxNumber")} value={fTaxNumber}
                        onChange={(e) => setFTaxNumber(e.target.value)} />
                    </div>
                  )}
                  <div className="cm-filter-actions">
                    <button className="cm-btn cm-btn--ghost cm-btn--sm" onClick={handleReset}>
                      {t("common.clear")}
                    </button>
                    <button className="cm-btn cm-btn--primary cm-btn--sm" onClick={handleSearch}>
                      {t("common.filter")}
                    </button>
                  </div>
                </div>
              )}

              {/* Results */}
              <div className="cm-clients-list">
                {searching ? (
                  <div className="cm-list-loading">
                    <div className="cm-spinner" />
                    <span>{t("common.loading")}</span>
                  </div>
                ) : filteredClients.length === 0 && hasSearched ? (
                  <div className="cm-list-empty">
                    <span>{t("clientManagement.noClientsFound")}</span>
                  </div>
                ) : (
                  filteredClients.map((c) => (
                    <ClientCard
                      key={c.id}
                      client={c}
                      selected={selectedClient?.id === c.id}
                      onClick={() => setSelectedClient(c)}
                      onDoubleClick={() => handleEditClient(c)}
                      onEdit={() => handleEditClient(c)}
                      t={t}
                    />
                  ))
                )}
              </div>

              {/* Add client button */}
              <div className="cm-left-footer">
                <button
                  className="cm-btn cm-btn--primary cm-btn--add"
                  onClick={() => navigate("/admin/clients/new")}
                >
                  <IconPlus /> {t("clientManagement.btnNewClient")}
                </button>
              </div>
            </section>

            {/* ── PART 2 : Contracts Table ───────────────────────── */}
            <section className="cm-right" aria-label={t("clientManagement.associatedContracts")}>
              {!selectedClient ? (
                <div className="cm-no-client">
                  <div className="cm-no-client-icon">👥</div>
                  <h3>{t("clientManagement.clientDetails")}</h3>
                  <p>{t("clientManagement.selectClientPrompt")}</p>
                </div>
              ) : (
                <div className="cm-contracts-section">
                  <div className="cm-contracts-header">
                    <div className="cm-contracts-header-info">
                      <h2 className="cm-contracts-title">
                        {t("clientManagement.associatedContracts")} — <span className="cm-accent">{clientName(selectedClient)}</span>
                      </h2>
                      <div className="cm-client-meta-row">
                        <span className="cm-contracts-id">{selectedClient.id}</span>

                        {selectedClient.type === "entreprise" ? (
                          <>
                            {Boolean(selectedClient.taxNumber || selectedClient.matriculeFiscale) && (
                              <>
                                <span className="cm-meta-divider" aria-hidden="true" />
                                <span className="cm-meta-item">
                                  <span className="cm-meta-label">{t("clientManagement.fields.taxNumber")}:</span>
                                  <span className="cm-meta-val">{selectedClient.taxNumber || selectedClient.matriculeFiscale}</span>
                                </span>
                              </>
                            )}
                            {Boolean(selectedClient.email) && (
                              <>
                                <span className="cm-meta-divider" aria-hidden="true" />
                                <span className="cm-meta-item">
                                  <span className="cm-meta-label">{t("clientManagement.fields.email")}:</span>
                                  <span className="cm-meta-val">{selectedClient.email}</span>
                                </span>
                              </>
                            )}
                          </>
                        ) : (
                          <>
                            {Boolean(selectedClient.cin) && (
                              <>
                                <span className="cm-meta-divider" aria-hidden="true" />
                                <span className="cm-meta-item">
                                  <span className="cm-meta-label">{t("clientManagement.fields.cin")}:</span>
                                  <span className="cm-meta-val">{selectedClient.cin}</span>
                                </span>
                              </>
                            )}
                            {!selectedClient.cin && Boolean(selectedClient.passport) && (
                              <>
                                <span className="cm-meta-divider" aria-hidden="true" />
                                <span className="cm-meta-item">
                                  <span className="cm-meta-label">{t("clientManagement.fields.passport")}:</span>
                                  <span className="cm-meta-val">{selectedClient.passport}</span>
                                </span>
                              </>
                            )}
                            {Boolean(selectedClient.phone) && (
                              <>
                                <span className="cm-meta-divider" aria-hidden="true" />
                                <span className="cm-meta-item">
                                  <span className="cm-meta-label">{t("clientManagement.fields.phone")}:</span>
                                  <span className="cm-meta-val">{selectedClient.phone}</span>
                                </span>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      className="cm-btn cm-btn--primary"
                      onClick={handleAddContract}
                    >
                      <IconPlus /> {t("clientManagement.btnNewContract")}
                    </button>
                  </div>

                  <ContractsTable
                    key={selectedClient.id}
                    client={selectedClient}
                    onAddContract={handleAddContract}
                  />
                </div>
              )}
            </section>
          </div>
        </main>
      </div>

      {/* ── Client Edit Modal ────────────────────────────────────── */}
      {editingClient && (
        <ClientEditModal
          client={editingClient}
          isOpen={Boolean(editingClient)}
          onClose={() => setEditingClient(null)}
          onSave={handleClientSaved}
        />
      )}
    </div>
  );
}

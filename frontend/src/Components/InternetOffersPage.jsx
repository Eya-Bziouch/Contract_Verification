import { useState, useEffect } from "react";
import { OfferSection, OffersPageLayout } from "./OffersPage";
import { useLanguage } from "./LanguageContext";

const API_BASE = "http://localhost:8080";

// ===========================================================================
// Internet Offers Data — base catalog definitions
// ===========================================================================

function IconHome() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

function IconMobile() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.55a11 11 0 0 1 14.08 0" />
      <path d="M1.42 9a16 16 0 0 1 21.16 0" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
      <circle cx="12" cy="20" r="1" fill="currentColor" />
    </svg>
  );
}

const INITIAL_FIXED_INTERNET_OFFERS = [
  {
    id:             "maxbox-5g",
    name:           "MAXBOX 5G",
    section:        "Fixe et internet",
    subcategoryKey: "offers.subcategories.broadband",
    isoDate:        "2025-08-12",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
  {
    id:             "fibre-optique",
    name:           "Fibre Optique",
    section:        "Fixe et internet",
    subcategoryKey: "offers.subcategories.broadband",
    isoDate:        "2025-07-03",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
  {
    id:             "flybox-prepayee",
    name:           "Flybox prépayée",
    section:        "Fixe et internet",
    subcategoryKey: "offers.subcategories.flybox",
    isoDate:        "2025-09-19",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
  {
    id:             "flybox-postpayee",
    name:           "Flybox Postpayée",
    section:        "Fixe et internet",
    subcategoryKey: "offers.subcategories.flybox",
    isoDate:        "2025-10-28",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
  {
    id:             "darbox-plus",
    name:           "Darbox Plus",
    section:        "Fixe et internet",
    subcategoryKey: "offers.subcategories.darbox",
    isoDate:        "2025-12-15",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
  {
    id:             "darbox",
    name:           "Darbox",
    section:        "Fixe et internet",
    subcategoryKey: "offers.subcategories.darbox",
    isoDate:        "2025-11-08",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
];

const INITIAL_MOBILE_INTERNET_OFFERS = [
  {
    id:             "airbox-prepayee",
    name:           "Airbox prépayée",
    section:        "Internet en mobilité",
    subcategoryKey: "offers.subcategories.airbox",
    isoDate:        "2026-01-06",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
  {
    id:             "airbox-postpayee",
    name:           "Airbox Postpayée",
    section:        "Internet en mobilité",
    subcategoryKey: "offers.subcategories.airbox",
    isoDate:        "2026-02-24",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
  {
    id:             "packs-sim-data",
    name:           "Packs SIM Data",
    section:        "Internet en mobilité",
    subcategoryKey: "offers.subcategories.simData",
    isoDate:        "2026-03-11",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
];

const TOTAL = INITIAL_FIXED_INTERNET_OFFERS.length + INITIAL_MOBILE_INTERNET_OFFERS.length;

// ===========================================================================
// Internet Offers Page — /offers/internet
// ===========================================================================

export default function InternetOffersPage() {
  const { t } = useLanguage();
  const [fixedOffers, setFixedOffers] = useState(INITIAL_FIXED_INTERNET_OFFERS);
  const [mobileInternetOffers, setMobileInternetOffers] = useState(INITIAL_MOBILE_INTERNET_OFFERS);

  useEffect(() => {
    let isMounted = true;
    fetch(`${API_BASE}/api/offers/type/internet`)
      .then((res) => (res.ok ? res.json() : []))
      .then((liveOffers) => {
        if (!isMounted || !Array.isArray(liveOffers)) return;

        // Build lookup map by lowercased trimmed name
        const liveMap = new Map();
        for (const item of liveOffers) {
          if (item.name) {
            liveMap.set(item.name.toLowerCase().trim(), item);
          }
        }

        const enrich = (list) =>
          list.map((offer) => {
            const live = liveMap.get(offer.name.toLowerCase().trim());
            const count = live?.enrolledCount !== undefined ? live.enrolledCount : 0;
            return {
              ...offer,
              mongoId: live?.id || offer.id,
              enrolledCount: count,
              customers: count,
            };
          });

        setFixedOffers(enrich(INITIAL_FIXED_INTERNET_OFFERS));
        setMobileInternetOffers(enrich(INITIAL_MOBILE_INTERNET_OFFERS));
      })
      .catch((err) => {
        console.error("Failed to load live internet offers:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <OffersPageLayout
      title={t("offers.internetTitle")}
      subtitle={t("offers.internetSubtitle")}
      totalCount={TOTAL}
    >
      <OfferSection
        title={t("offers.fixedInternetTitle")}
        description={t("offers.fixedInternetDesc")}
        icon={IconHome}
        offers={fixedOffers}
      />
      <OfferSection
        title={t("offers.mobileInternetTitle")}
        description={t("offers.mobileInternetDesc")}
        icon={IconMobile}
        offers={mobileInternetOffers}
      />
    </OffersPageLayout>
  );
}

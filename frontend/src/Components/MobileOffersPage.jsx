import { useState, useEffect } from "react";
import { OfferSection, OffersPageLayout } from "./OffersPage";
import { useLanguage } from "./LanguageContext";

const API_BASE = "http://localhost:8080";

// ===========================================================================
// Mobile Offers Data — base catalog definitions
// ===========================================================================

function IconPhone() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.5" />
    </svg>
  );
}

function IconSignal() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="1" y1="6" x2="1" y2="18" />
      <line x1="6" y1="10" x2="6" y2="18" />
      <line x1="11" y1="4" x2="11" y2="18" />
      <line x1="16" y1="8" x2="16" y2="18" />
      <line x1="21" y1="2" x2="21" y2="18" />
    </svg>
  );
}

const INITIAL_PREPAID_OFFERS = [
  {
    id:             "max-bonus",
    name:           "Max Bonus",
    section:        "Offres prépayées",
    subcategoryKey: "offers.subcategories.prepaid",
    isoDate:        "2026-01-05",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
  {
    id:             "edawa5",
    name:           "Edawa5",
    section:        "Offres prépayées",
    subcategoryKey: "offers.subcategories.prepaid",
    isoDate:        "2026-02-18",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
  {
    id:             "3alamni",
    name:           "3alamni",
    section:        "Offres prépayées",
    subcategoryKey: "offers.subcategories.prepaid",
    isoDate:        "2026-03-10",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
];

const INITIAL_POSTPAID_OFFERS = [
  {
    id:             "giga-klem",
    name:           "Giga Klem",
    section:        "Offres postpayées",
    subcategoryKey: "offers.subcategories.postpaid",
    isoDate:        "2025-11-22",
    enrolledCount:  0,
    customers:      0,
    status:         "Active",
  },
];

const TOTAL = INITIAL_PREPAID_OFFERS.length + INITIAL_POSTPAID_OFFERS.length;

// ===========================================================================
// Mobile Offers Page — /offers/mobile
// ===========================================================================

export default function MobileOffersPage() {
  const { t } = useLanguage();
  const [prepaidOffers, setPrepaidOffers] = useState(INITIAL_PREPAID_OFFERS);
  const [postpaidOffers, setPostpaidOffers] = useState(INITIAL_POSTPAID_OFFERS);

  useEffect(() => {
    let isMounted = true;
    fetch(`${API_BASE}/api/offers/type/mobile`)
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

        setPrepaidOffers(enrich(INITIAL_PREPAID_OFFERS));
        setPostpaidOffers(enrich(INITIAL_POSTPAID_OFFERS));
      })
      .catch((err) => {
        console.error("Failed to load live mobile offers:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <OffersPageLayout
      title={t("offers.mobileTitle")}
      subtitle={t("offers.mobileSubtitle")}
      totalCount={TOTAL}
    >
      <OfferSection
        title={t("offers.prepaidTitle")}
        description={t("offers.prepaidDesc")}
        icon={IconPhone}
        offers={prepaidOffers}
      />
      <OfferSection
        title={t("offers.postpaidTitle")}
        description={t("offers.postpaidDesc")}
        icon={IconSignal}
        offers={postpaidOffers}
      />
    </OffersPageLayout>
  );
}

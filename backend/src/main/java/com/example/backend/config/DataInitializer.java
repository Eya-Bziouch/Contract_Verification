package com.example.backend.config;

import com.example.backend.model.Offer;
import com.example.backend.repository.OfferRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;

/**
 * Seeds the offers collection with default mobile and internet offers
 * on first startup (if the collection is empty).
 */
@Configuration
public class DataInitializer {

    @Autowired
    private OfferRepository offerRepository;

    @Bean
    public CommandLineRunner seedOffers() {
        return args -> {
            if (offerRepository.countByIsActiveTrue() > 0) return;

            // ── Mobile Offers ──────────────────────────────────────────────
            offerRepository.save(new Offer(
                    "Mobile Standard",
                    "mobile",
                    "Forfait mobile 50 Go — appels et SMS illimités, data 4G",
                    new BigDecimal("9.99")
            ));
            offerRepository.save(new Offer(
                    "Mobile Gold",
                    "mobile",
                    "Forfait mobile 100 Go — appels et SMS illimités, data 4G+",
                    new BigDecimal("19.99")
            ));
            offerRepository.save(new Offer(
                    "Mobile Premium",
                    "mobile",
                    "Forfait mobile illimité — data 5G, roaming Europe inclus",
                    new BigDecimal("34.99")
            ));

            // ── Internet Offers ────────────────────────────────────────────
            offerRepository.save(new Offer(
                    "Internet Classique",
                    "internet",
                    "Box Internet ADSL jusqu'à 20 Mb/s — installation incluse",
                    new BigDecimal("24.99")
            ));
            offerRepository.save(new Offer(
                    "Internet Fibre 50 Mb",
                    "internet",
                    "Box Internet Fibre 50 Mb/s symétrique — TV incluse",
                    new BigDecimal("39.99")
            ));
            offerRepository.save(new Offer(
                    "Internet 5G",
                    "internet",
                    "Connexion 5G fixe jusqu'à 300 Mb/s — sans engagement",
                    new BigDecimal("59.99")
            ));

            System.out.println("[DataInitializer] 6 offres créées avec succès.");
        };
    }
}

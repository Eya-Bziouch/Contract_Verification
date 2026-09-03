package com.example.backend.repository;

import com.example.backend.model.Offer;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OfferRepository extends MongoRepository<Offer, String> {

    List<Offer> findByIsActiveTrue();
    List<Offer> findByTypeAndIsActiveTrue(String type);
    long countByIsActiveTrue();
}

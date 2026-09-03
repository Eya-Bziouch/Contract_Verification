package com.example.backend.repository;

import com.example.backend.model.Contract;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ContractRepository extends MongoRepository<Contract, String> {

    List<Contract> findByClientId(String clientId);
    List<Contract> findByStatus(String status);

    /** Only returns pending contracts that have NOT been dismissed from the cart. */
    List<Contract> findByStatusAndDismissedFalse(String status);

    List<Contract> findByClientIdAndStatus(String clientId, String status);
    boolean existsByClientIdAndStatus(String clientId, String status);
}

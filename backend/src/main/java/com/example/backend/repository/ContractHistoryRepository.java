package com.example.backend.repository;

import com.example.backend.model.ContractHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ContractHistoryRepository extends MongoRepository<ContractHistory, String> {

    /** Full chronological timeline for a single contract. */
    List<ContractHistory> findByContractIdOrderByTimestampAsc(String contractId);

    /** All history entries for a given client (any contract). */
    List<ContractHistory> findByClientIdOrderByTimestampDesc(String clientId);

    /** Paginated global history (used by the admin history view). */
    Page<ContractHistory> findAll(Pageable pageable);
}

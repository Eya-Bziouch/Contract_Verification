package com.example.backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.util.Map;

/**
 * Generates unique Contract IDs in the format C######
 * using atomic MongoDB findAndModify counter.
 */
@Service
public class ContractIdGenerator {

    @Autowired
    private MongoTemplate mongoTemplate;

    public String generateContractId() {
        Query query = new Query(Criteria.where("_id").is("contractId"));
        Update update = new Update().inc("value", 1);
        FindAndModifyOptions options = FindAndModifyOptions.options().upsert(true).returnNew(true);

        Map result = mongoTemplate.findAndModify(query, update, options, Map.class, "counters");

        Long nextNumber = 1L;
        if (result != null && result.get("value") != null) {
            nextNumber = ((Number) result.get("value")).longValue();
        }

        return "C" + String.format("%06d", nextNumber);
    }
}

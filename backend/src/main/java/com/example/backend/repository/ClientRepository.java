package com.example.backend.repository;

import com.example.backend.model.Client;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClientRepository extends MongoRepository<Client, String> {

    Optional<Client> findByEmail(String email);
    Optional<Client> findByCin(String cin);
    Optional<Client> findByPassport(String passport);
    Optional<Client> findByTaxNumber(String taxNumber);
    Optional<Client> findByCompanyName(String companyName);

    Optional<Client> findFirstByEmailAndIdNot(String email, String id);
    Optional<Client> findFirstByCinAndIdNot(String cin, String id);
    Optional<Client> findFirstByPassportAndIdNot(String passport, String id);
    Optional<Client> findFirstByTaxNumberAndIdNot(String taxNumber, String id);
    Optional<Client> findFirstByCompanyNameAndIdNot(String companyName, String id);

    List<Client> findByType(String type);

    // Grand Public search
    @Query("{ 'type': 'grand_public', $and: [ " +
           "  { $or: [ { 'lastname':  { $regex: ?0, $options: 'i' } }, { $expr: { $eq: [?0, ''] } } ] }, " +
           "  { $or: [ { 'firstname': { $regex: ?1, $options: 'i' } }, { $expr: { $eq: [?1, ''] } } ] }, " +
           "  { $or: [ { 'cin':       { $regex: ?2, $options: 'i' } }, { $expr: { $eq: [?2, ''] } } ] }, " +
           "  { $or: [ { 'passport':  { $regex: ?3, $options: 'i' } }, { $expr: { $eq: [?3, ''] } } ] }  " +
           "] }")
    List<Client> searchGrandPublic(String lastname, String firstname, String cin, String passport);

    // Entreprise search
    @Query("{ 'type': 'entreprise', $and: [ " +
           "  { $or: [ { 'companyName': { $regex: ?0, $options: 'i' } }, { $expr: { $eq: [?0, ''] } } ] }, " +
           "  { $or: [ { 'taxNumber':   { $regex: ?1, $options: 'i' } }, { $expr: { $eq: [?1, ''] } } ] }  " +
           "] }")
    List<Client> searchEntreprise(String companyName, String taxNumber);
}

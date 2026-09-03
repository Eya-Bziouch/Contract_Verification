package com.example.backend.controller;

import com.example.backend.dto.UpdateClientRequest;
import com.example.backend.model.Client;
import com.example.backend.repository.ClientRepository;
import com.example.backend.repository.ContractRepository;
import com.example.backend.service.ClientIdGenerator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.http.ResponseEntity;

import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ClientControllerTest {

    @Mock
    private ClientRepository clientRepository;

    @Mock
    private ContractRepository contractRepository;

    @Mock
    private ClientIdGenerator clientIdGenerator;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private com.example.backend.repository.UserRepository userRepository;

    @InjectMocks
    private ClientController clientController;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        when(passwordEncoder.encode(any(CharSequence.class))).thenAnswer(i -> "hashed_" + i.getArgument(0));
    }

    @Test
    void testCreateClient_SuccessWithPassword() {
        Client client = new Client();
        client.setId("CUST000005");
        client.setType("grand_public");
        client.setEmail("test.new@example.com");
        client.setFirstname("Mohamed");
        client.setLastname("Ben Ali");
        client.setPassword("SecurePass123!");

        when(clientRepository.findByEmail("test.new@example.com")).thenReturn(Optional.empty());
        when(clientRepository.existsById("CUST000005")).thenReturn(false);
        when(clientRepository.save(any(Client.class))).thenAnswer(i -> i.getArgument(0));

        ResponseEntity<?> response = clientController.createClient(client);

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());
        assertTrue(response.getBody() instanceof Map);
        Map<?, ?> map = (Map<?, ?>) response.getBody();
        assertEquals("Client créé avec succès", map.get("message"));

        verify(passwordEncoder, times(1)).encode("SecurePass123!");
        verify(clientRepository, times(1)).save(client);
        verify(userRepository, times(1)).save(argThat(user ->
                "CUST000005".equals(user.getLoginId()) &&
                "CLIENT".equals(user.getRole()) &&
                "hashed_SecurePass123!".equals(user.getPassword()) &&
                "CUST000005".equals(user.getLinkedClientId())
        ));
        assertEquals("hashed_SecurePass123!", client.getPassword());
        assertNotNull(client.getPasswordUpdatedAt());
        assertEquals(false, client.getMustResetPassword());
    }

    @Test
    void testCreateClient_MissingPassword_Returns400() {
        Client client = new Client();
        client.setId("CUST000005");
        client.setType("grand_public");
        client.setEmail("test.new@example.com");
        client.setPassword("");

        ResponseEntity<?> response = clientController.createClient(client);

        assertEquals(400, response.getStatusCode().value());
        verify(clientRepository, never()).save(any(Client.class));
    }

    @Test
    void testCreateClient_ShortPassword_Returns400() {
        Client client = new Client();
        client.setId("CUST000005");
        client.setType("grand_public");
        client.setEmail("test.new@example.com");
        client.setPassword("123");

        ResponseEntity<?> response = clientController.createClient(client);

        assertEquals(400, response.getStatusCode().value());
        verify(clientRepository, never()).save(any(Client.class));
    }

    @Test
    void testUpdateClient_GrandPublic_Success() {
        Client existing = new Client();
        existing.setId("CUST000004");
        existing.setType("grand_public");
        existing.setFirstname("Alii");
        existing.setLastname("Ahmed");
        existing.setEmail("old@example.com");
        existing.setPhone("+216 11111111");
        existing.setAddress("Tunis");
        existing.setIdType("cin");
        existing.setCin("12345678");

        when(clientRepository.findById("CUST000004")).thenReturn(Optional.of(existing));
        when(clientRepository.findFirstByEmailAndIdNot(anyString(), eq("CUST000004"))).thenReturn(Optional.empty());
        when(clientRepository.findFirstByCinAndIdNot(anyString(), eq("CUST000004"))).thenReturn(Optional.empty());
        when(clientRepository.save(any(Client.class))).thenAnswer(i -> i.getArgument(0));

        UpdateClientRequest request = new UpdateClientRequest();
        request.setType("grand_public");
        request.setFirstname("Ali");
        request.setLastname("Ahmed");
        request.setEmail("ali.ahmed@example.com");
        request.setPhone("+216 22222222");
        request.setAddress("Ariana, Tunis");
        request.setIdType("cin");
        request.setCin("12345678");

        ResponseEntity<?> response = clientController.updateClient("CUST000004", request);

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());
        assertTrue(response.getBody() instanceof Map);
        Map<?, ?> map = (Map<?, ?>) response.getBody();
        assertEquals("Client mis à jour avec succès", map.get("message"));

        verify(clientRepository, times(1)).save(existing);
        assertEquals("Ali", existing.getFirstname());
        assertEquals("ali.ahmed@example.com", existing.getEmail());
    }

    @Test
    void testUpdateClient_EmailConflict_Returns409() {
        Client existing = new Client();
        existing.setId("CUST000004");
        existing.setEmail("ali@example.com");

        Client otherClient = new Client();
        otherClient.setId("CUST000002");
        otherClient.setEmail("taken@example.com");

        when(clientRepository.findById("CUST000004")).thenReturn(Optional.of(existing));
        when(clientRepository.findFirstByEmailAndIdNot("taken@example.com", "CUST000004"))
                .thenReturn(Optional.of(otherClient));

        UpdateClientRequest request = new UpdateClientRequest();
        request.setEmail("taken@example.com");

        ResponseEntity<?> response = clientController.updateClient("CUST000004", request);

        assertEquals(409, response.getStatusCode().value());
        verify(clientRepository, never()).save(any(Client.class));
    }

    @Test
    void testUpdateClient_NotFound_Returns404() {
        when(clientRepository.findById("NON_EXISTENT")).thenReturn(Optional.empty());

        UpdateClientRequest request = new UpdateClientRequest();
        request.setEmail("test@example.com");

        ResponseEntity<?> response = clientController.updateClient("NON_EXISTENT", request);

        assertEquals(404, response.getStatusCode().value());
    }

    @Test
    void testUpdateClient_WithPassword_Success() {
        Client existing = new Client();
        existing.setId("CUST000004");
        existing.setType("grand_public");
        existing.setPassword("old_hash");

        com.example.backend.model.User linkedUser = new com.example.backend.model.User(
                "CUST000004", "old_hash", "CLIENT", "test@example.com", "Test User"
        );

        when(clientRepository.findById("CUST000004")).thenReturn(Optional.of(existing));
        when(userRepository.findByLoginId("CUST000004")).thenReturn(linkedUser);
        when(clientRepository.save(any(Client.class))).thenAnswer(i -> i.getArgument(0));

        UpdateClientRequest request = new UpdateClientRequest();
        request.setPassword("NewSecurePass123!");

        ResponseEntity<?> response = clientController.updateClient("CUST000004", request);

        assertEquals(200, response.getStatusCode().value());
        verify(passwordEncoder, times(1)).encode("NewSecurePass123!");
        verify(clientRepository, times(1)).save(existing);
        verify(userRepository, times(1)).save(linkedUser);
        assertEquals("hashed_NewSecurePass123!", existing.getPassword());
        assertEquals("hashed_NewSecurePass123!", linkedUser.getPassword());
        assertNotNull(existing.getPasswordUpdatedAt());
    }
}

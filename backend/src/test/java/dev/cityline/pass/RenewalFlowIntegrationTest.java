package dev.cityline.pass;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RenewalFlowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        return body.get("token").asText();
    }

    @Test
    @DisplayName("seeded rider can sign in and see the live pass")
    void riderSeesCurrentPass() throws Exception {
        String token = login("rider@cityline.app", "Rider@2026");

        // Look the seeded pass up by number: sibling tests issue newer passes into the same
        // in-memory database, so list order is not guaranteed to be stable here.
        String seeded = "$[?(@.passNumber=='BP-2026-00001')]";
        mockMvc.perform(get("/api/passes").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath(seeded + ".passType.code").value(org.hamcrest.Matchers.contains("STUDENT")))
                .andExpect(jsonPath(seeded + ".status").value(org.hamcrest.Matchers.contains("EXPIRING_SOON")))
                .andExpect(jsonPath(seeded + ".daysRemaining").value(org.hamcrest.Matchers.contains(6)));

        mockMvc.perform(get("/api/insights/summary").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiringSoon").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)));
    }

    @Test
    @DisplayName("concession renewal requires a document, is reviewed, then paid")
    void renewalLifecycle() throws Exception {
        String rider = login("rider@cityline.app", "Rider@2026");
        String clerk = login("clerk@cityline.app", "Clerk@2026");

        JsonNode quote = objectMapper.readTree(mockMvc.perform(post("/api/catalog/fare-quote")
                        .header("Authorization", "Bearer " + rider)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"passTypeId":2,"routeId":7,"durationMonths":3}
                                """))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        assertThat(quote.get("totalAmount").asDouble()).isGreaterThan(0);
        assertThat(quote.get("concessionAmount").asDouble()).isGreaterThan(0);

        mockMvc.perform(post("/api/renewals")
                        .header("Authorization", "Bearer " + rider)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"passTypeId":2,"routeId":7,"durationMonths":3}
                                """))
                .andExpect(status().isBadRequest());

        MvcResult created = mockMvc.perform(post("/api/renewals")
                        .header("Authorization", "Bearer " + rider)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"passTypeId":2,"routeId":7,"durationMonths":3,
                                 "documentName":"College ID card (2026-27)",
                                 "contactPhone":"9876540122"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"))
                .andReturn();
        long applicationId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/review/queue").header("Authorization", "Bearer " + rider))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/review/queue/" + applicationId + "/decision")
                        .header("Authorization", "Bearer " + clerk)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approve":true,"remark":"ID verified at the counter."}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(post("/api/renewals/" + applicationId + "/pay")
                        .header("Authorization", "Bearer " + rider)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"method":"UPI"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.payment.status").value("SUCCESS"))
                .andExpect(jsonPath("$.passNumber").exists());

        mockMvc.perform(get("/api/renewals/" + applicationId).header("Authorization", "Bearer " + rider))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));
    }

    @Test
    @DisplayName("general pass auto-approves so the rider can pay immediately")
    void generalPassAutoApproves() throws Exception {
        String rider = login("fatima.sheikh@example.com", "Rider@2026");

        mockMvc.perform(post("/api/renewals")
                        .header("Authorization", "Bearer " + rider)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"passTypeId":1,"routeId":1,"durationMonths":1}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.canPay").value(true));
    }

    @Test
    @DisplayName("rejecting without a reason is refused")
    void rejectionNeedsReason() throws Exception {
        String clerk = login("clerk@cityline.app", "Clerk@2026");

        mockMvc.perform(post("/api/review/queue/1/decision")
                        .header("Authorization", "Bearer " + clerk)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approve":false,"remark":""}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("unauthenticated access is rejected as JSON")
    void requiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/passes"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("unauthorized"));
    }
}

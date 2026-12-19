package com.rit.canteen.sales.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

/**
 * REST Client for communicating with the standalone Ritz Token microservice
 * hosted at https://ritz.rit-services.in or Proxmox VM.
 * Implements the RITZ Wallet External Project Integration Guide specification.
 */
@Component
public class RitzTokenRemoteClient {

    private static final Logger log = LoggerFactory.getLogger(RitzTokenRemoteClient.class);

    @Value("${ritz.service.enabled:true}")
    private boolean enabled;

    @Value("${ritz.service.base-url:https://ritz.rit-services.in}")
    private String baseUrl;

    @Value("${ritz.service.api-key:ritz-secret-api-key-2026}")
    private String apiKey;

    private final RestTemplate restTemplate;

    public RitzTokenRemoteClient(RestTemplateBuilder builder) {
        this.restTemplate = builder
                .setConnectTimeout(Duration.ofSeconds(4))
                .setReadTimeout(Duration.ofSeconds(8))
                .build();
    }

    public boolean isEnabled() {
        return enabled;
    }

    public String getCleanBaseUrl() {
        if (baseUrl == null || baseUrl.isBlank()) return "https://ritz.rit-services.in";
        String clean = baseUrl.trim();
        while (clean.endsWith("/")) {
            clean = clean.substring(0, clean.length() - 1);
        }
        if (clean.endsWith("/api/v1/tokens")) {
            clean = clean.substring(0, clean.length() - "/api/v1/tokens".length());
        } else if (clean.endsWith("/api/v1")) {
            clean = clean.substring(0, clean.length() - "/api/v1".length());
        }
        while (clean.endsWith("/")) {
            clean = clean.substring(0, clean.length() - 1);
        }
        return clean;
    }

    private HttpHeaders createHeaders(String idempotencyKey) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-API-KEY", apiKey);
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            headers.set("Idempotency-Key", idempotencyKey);
        }
        return headers;
    }

    private String normalizePhone(String phone) {
        if (phone == null) return "";
        String digits = phone.replaceAll("\\D", "");
        if (digits.length() > 10) {
            return digits.substring(digits.length() - 10);
        }
        return digits;
    }

    /**
     * Check user balance by phone number:
     * GET /api/v1/students/phone/{phoneNumber}/balance
     */
    public BigDecimal getBalanceByPhone(String phoneNumber) {
        String phone = normalizePhone(phoneNumber);
        if (phone.isEmpty()) return BigDecimal.ZERO;

        try {
            HttpEntity<Void> entity = new HttpEntity<>(createHeaders(null));
            String url = getCleanBaseUrl() + "/api/v1/students/phone/" + phone + "/balance";
            ResponseEntity<Map> resp = restTemplate.exchange(url, HttpMethod.GET, entity, Map.class);
            if (resp.getStatusCode().is2xxSuccessful() && resp.getBody() != null) {
                Object bal = resp.getBody().get("balance");
                return bal != null ? new BigDecimal(bal.toString()) : BigDecimal.ZERO;
            }
        } catch (Exception e) {
            log.warn("Direct phone balance fetch failed from Ritz server ({}): {}", phone, e.getMessage());
        }
        return BigDecimal.ZERO;
    }

    /**
     * Legacy ID balance check with fallback
     */
    public BigDecimal getBalance(Long userId) {
        try {
            HttpEntity<Void> entity = new HttpEntity<>(createHeaders(null));
            String url = getCleanBaseUrl() + "/api/v1/tokens/balance/" + userId;
            ResponseEntity<Map> resp = restTemplate.exchange(url, HttpMethod.GET, entity, Map.class);
            if (resp.getStatusCode().is2xxSuccessful() && resp.getBody() != null) {
                Object bal = resp.getBody().get("balance");
                return bal != null ? new BigDecimal(bal.toString()) : BigDecimal.ZERO;
            }
        } catch (Exception e) {
            log.warn("Failed to fetch balance from Ritz Remote Service for userId {}: {}", userId, e.getMessage());
        }
        return BigDecimal.ZERO;
    }

    /**
     * Validate balance before order placement:
     * POST /api/v1/transactions/validate
     */
    public boolean validateBalance(String phoneNumber, BigDecimal amount) {
        String phone = normalizePhone(phoneNumber);
        if (phone.isEmpty()) return false;

        try {
            Map<String, Object> body = Map.of(
                    "phone_number", phone,
                    "amount", amount
            );
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, createHeaders(null));
            String url = getCleanBaseUrl() + "/api/v1/transactions/validate";
            ResponseEntity<Map> resp = restTemplate.postForEntity(url, entity, Map.class);
            if (resp.getStatusCode().is2xxSuccessful() && resp.getBody() != null) {
                Object valid = resp.getBody().get("valid");
                return Boolean.TRUE.equals(valid);
            }
        } catch (Exception e) {
            log.warn("Ritz balance pre-validation error: {}", e.getMessage());
        }
        return true; // allow backend spend call to make final atomic decision
    }

    /**
     * Deduct / Spend tokens (Purchase):
     * POST /api/v1/transactions/debit with Idempotency-Key
     */
    public Map<String, Object> debit(String phoneNumber, BigDecimal amount, String orderRef, String description) {
        String phone = normalizePhone(phoneNumber);
        String idemKey = "IDEM-" + orderRef;

        Map<String, Object> body = new HashMap<>();
        body.put("phone_number", phone);
        body.put("amount", amount);
        body.put("reference_id", orderRef);
        body.put("merchant_id", "TILLO");
        body.put("description", description != null ? description : "Canteen Food Order");

        try {
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, createHeaders(idemKey));
            String url = getCleanBaseUrl() + "/api/v1/transactions/debit";
            ResponseEntity<Map> resp = restTemplate.postForEntity(url, entity, Map.class);
            return resp.getBody();
        } catch (Exception e) {
            log.error("Debit call failed on Ritz server for phone {} order {}: {}", phone, orderRef, e.getMessage());
            throw new RuntimeException("Ritz Service debit failed: " + e.getMessage());
        }
    }

    public Map<String, Object> topUp(Long userId, String userName, String mobile, BigDecimal amount, String refId, String desc) {
        String phone = normalizePhone(mobile);
        try {
            Map<String, Object> body = Map.of(
                    "userId", userId,
                    "userName", userName != null ? userName : "",
                    "mobileNumber", phone,
                    "amount", amount,
                    "referenceId", refId,
                    "description", desc != null ? desc : "Wallet Top Up"
            );
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, createHeaders(null));
            String url = getCleanBaseUrl() + "/api/v1/tokens/topup";
            ResponseEntity<Map> resp = restTemplate.postForEntity(url, entity, Map.class);
            return resp.getBody();
        } catch (Exception e) {
            log.error("TopUp failed via Ritz Remote Service: {}", e.getMessage());
            return Map.of("success", false, "error", e.getMessage());
        }
    }

    public Map<String, Object> spend(Long userId, BigDecimal amount, String orderRef, String desc) {
        return debit(String.valueOf(userId), amount, orderRef, desc);
    }

    /**
     * Refund transaction on Ritz server:
     * POST /api/v1/transactions/refund
     */
    public Map<String, Object> refund(String phoneNumber, BigDecimal amount, String orderRef, String reason) {
        String phone = normalizePhone(phoneNumber);
        String idemKey = "REF-" + orderRef;

        Map<String, Object> body = new HashMap<>();
        body.put("phone_number", phone);
        body.put("amount", amount);
        body.put("reference_id", orderRef);
        body.put("reason", reason != null ? reason : "Order Cancelled");

        try {
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, createHeaders(idemKey));
            String url = getCleanBaseUrl() + "/api/v1/transactions/refund";
            ResponseEntity<Map> resp = restTemplate.postForEntity(url, entity, Map.class);
            return resp.getBody();
        } catch (Exception e) {
            log.warn("Refund on /api/v1/transactions/refund failed: {}", e.getMessage());
            return Map.of("success", false, "error", e.getMessage());
        }
    }

    public Map<String, Object> getGlobalStats() {
        try {
            HttpEntity<Void> entity = new HttpEntity<>(createHeaders(null));
            ResponseEntity<Map> resp = restTemplate.exchange(
                    getCleanBaseUrl() + "/api/v1/tokens/stats",
                    HttpMethod.GET,
                    entity,
                    Map.class
            );
            return resp.getBody();
        } catch (Exception e) {
            log.error("Failed to fetch stats from Ritz Remote Service: {}", e.getMessage());
            return Map.of("error", e.getMessage());
        }
    }
}

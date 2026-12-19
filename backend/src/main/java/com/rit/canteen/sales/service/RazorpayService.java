package com.rit.canteen.sales.service;

import com.razorpay.Order;
import com.razorpay.Payment;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import com.rit.canteen.sales.model.PaymentGatewayConfig;
import com.rit.canteen.sales.repository.PaymentGatewayConfigRepository;
import jakarta.annotation.PostConstruct;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Thin wrapper around the official Razorpay Java SDK.
 * Supports runtime switching between TEST and LIVE API keys persisted in the database.
 * Secret keys never leave the server.
 */
@Service
public class RazorpayService {

    private static final Logger log = LoggerFactory.getLogger(RazorpayService.class);

    public static final String MODE_TEST = "TEST";
    public static final String MODE_LIVE = "LIVE";

    @Value("${razorpay.key.id:}")
    private String fallbackKeyId;

    @Value("${razorpay.key.secret:}")
    private String fallbackKeySecret;

    @Value("${razorpay.test.key.id:}")
    private String testKeyId;

    @Value("${razorpay.test.key.secret:}")
    private String testKeySecret;

    @Value("${razorpay.live.key.id:}")
    private String liveKeyId;

    @Value("${razorpay.live.key.secret:}")
    private String liveKeySecret;

    @Value("${razorpay.test-mode:true}")
    private boolean defaultTestMode;

    @Value("${razorpay.webhook.secret:}")
    private String webhookSecret;

    @Autowired(required = false)
    private PaymentGatewayConfigRepository configRepository;

    private volatile boolean testMode = true;
    private volatile String lastUpdatedBy = "system";
    private volatile LocalDateTime lastUpdatedAt;

    @PostConstruct
    public void init() {
        // Backfill test/live keys from generic razorpay.key.* if specific ones were omitted
        if (isBlank(testKeyId) && !isBlank(fallbackKeyId) && fallbackKeyId.startsWith("rzp_test_")) {
            testKeyId = fallbackKeyId;
            testKeySecret = fallbackKeySecret;
        }
        if (isBlank(liveKeyId) && !isBlank(fallbackKeyId) && fallbackKeyId.startsWith("rzp_live_")) {
            liveKeyId = fallbackKeyId;
            liveKeySecret = fallbackKeySecret;
        }

        boolean initialMode = defaultTestMode;
        if (initialMode && !isTestConfigured() && isLiveConfigured()) {
            initialMode = false;
        } else if (!initialMode && !isLiveConfigured() && isTestConfigured()) {
            initialMode = true;
        }

        if (configRepository != null) {
            try {
                PaymentGatewayConfig config = configRepository.findById(1L).orElse(null);
                if (config != null) {
                    // Only honor persisted mode if keys for that mode are configured
                    if (config.isTestMode() && isTestConfigured()) {
                        this.testMode = true;
                    } else if (!config.isTestMode() && isLiveConfigured()) {
                        this.testMode = false;
                    } else {
                        this.testMode = initialMode;
                    }
                    this.lastUpdatedBy = config.getUpdatedBy();
                    this.lastUpdatedAt = config.getUpdatedAt();
                } else {
                    this.testMode = initialMode;
                    this.lastUpdatedBy = "system-init";
                    this.lastUpdatedAt = LocalDateTime.now();
                    configRepository.save(new PaymentGatewayConfig(this.testMode, this.lastUpdatedBy));
                }
            } catch (Exception e) {
                log.warn("Could not load PaymentGatewayConfig from DB, using default testMode={}: {}", initialMode, e.getMessage());
                this.testMode = initialMode;
            }
        } else {
            this.testMode = initialMode;
        }

        log.info("Razorpay initialized in {} mode (active key: {})", getActiveMode(), getKeyId());
    }

    public boolean isTestMode() {
        return testMode;
    }

    public String getActiveMode() {
        return testMode ? MODE_TEST : MODE_LIVE;
    }

    public boolean isTestConfigured() {
        return !isBlank(testKeyId) && !isBlank(testKeySecret) && testKeyId.startsWith("rzp_test_");
    }

    public boolean isLiveConfigured() {
        return !isBlank(liveKeyId) && !isBlank(liveKeySecret) && liveKeyId.startsWith("rzp_live_");
    }

    public boolean isConfigured() {
        KeyPair pair = resolveKeys(null);
        return !isBlank(pair.id()) && !isBlank(pair.secret());
    }

    public String getKeyId() {
        return resolveKeys(null).id();
    }

    public boolean hasWebhookSecret() {
        return !isBlank(webhookSecret);
    }

    @Transactional
    public synchronized Map<String, Object> setTestMode(boolean enableTestMode, String updatedBy) {
        if (enableTestMode && !isTestConfigured()) {
            throw new IllegalStateException("Razorpay TEST keys are not configured on the server.");
        }
        if (!enableTestMode && !isLiveConfigured()) {
            throw new IllegalStateException("Razorpay LIVE keys are not configured on the server.");
        }

        String actor = !isBlank(updatedBy) ? updatedBy : "admin";
        LocalDateTime now = LocalDateTime.now();

        if (configRepository != null) {
            PaymentGatewayConfig config = configRepository.findById(1L)
                .orElseGet(() -> new PaymentGatewayConfig(enableTestMode, actor));
            config.setTestMode(enableTestMode);
            config.setUpdatedBy(actor);
            config.setUpdatedAt(now);
            configRepository.save(config);
        }

        this.testMode = enableTestMode;
        this.lastUpdatedBy = actor;
        this.lastUpdatedAt = now;

        log.info("Razorpay gateway mode switched to {} (keyId={}) by {}",
            getActiveMode(), getKeyId(), actor);

        return getGatewayStatus();
    }

    public Map<String, Object> getGatewayStatus() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("testMode", testMode);
        status.put("mode", getActiveMode());
        status.put("activeKeyId", getKeyId());
        status.put("configured", isConfigured());
        status.put("testConfigured", isTestConfigured());
        status.put("liveConfigured", isLiveConfigured());
        status.put("testKeyId", isTestConfigured() ? testKeyId : null);
        status.put("liveKeyId", isLiveConfigured() ? liveKeyId : null);
        status.put("updatedBy", lastUpdatedBy);
        status.put("updatedAt", lastUpdatedAt);
        return status;
    }

    private KeyPair resolveKeys(String modeOverride) {
        boolean useTest;
        if (MODE_TEST.equalsIgnoreCase(modeOverride)) {
            useTest = true;
        } else if (MODE_LIVE.equalsIgnoreCase(modeOverride)) {
            useTest = false;
        } else {
            useTest = this.testMode;
        }

        if (useTest) {
            if (!isBlank(testKeyId) && !isBlank(testKeySecret)) {
                return new KeyPair(testKeyId, testKeySecret);
            }
        } else {
            if (!isBlank(liveKeyId) && !isBlank(liveKeySecret)) {
                return new KeyPair(liveKeyId, liveKeySecret);
            }
        }
        return new KeyPair(fallbackKeyId, fallbackKeySecret);
    }

    private RazorpayClient client(String modeOverride) throws RazorpayException {
        KeyPair pair = resolveKeys(modeOverride);
        if (isBlank(pair.id()) || isBlank(pair.secret())) {
            throw new RazorpayException("Razorpay is not configured for mode "
                + (modeOverride != null ? modeOverride : getActiveMode())
                + ". Set RAZORPAY_TEST_KEY_ID/SECRET and RAZORPAY_LIVE_KEY_ID/SECRET.");
        }
        return new RazorpayClient(pair.id(), pair.secret());
    }

    /**
     * Creates a Razorpay Order for the given INR amount using the currently active mode.
     * @param amountInr amount in rupees (e.g. 120.00)
     * @param receipt short unique receipt id (max 40 chars for Razorpay)
     * @param notes optional notes map
     */
    public Order createOrder(BigDecimal amountInr, String receipt, Map<String, String> notes) throws RazorpayException {
        long amountPaise = toPaise(amountInr);
        if (amountPaise < 100) {
            throw new RazorpayException("Minimum payment amount is ₹1.00");
        }

        JSONObject options = new JSONObject();
        options.put("amount", amountPaise);
        options.put("currency", "INR");
        options.put("receipt", receipt != null && receipt.length() > 40 ? receipt.substring(0, 40) : receipt);
        options.put("payment_capture", 1); // auto-capture

        if (notes != null && !notes.isEmpty()) {
            JSONObject notesJson = new JSONObject();
            notes.forEach(notesJson::put);
            options.put("notes", notesJson);
        }

        Order order = client(null).orders.create(options);
        log.info("Created Razorpay order {} ({} mode) for {} paise", order.get("id"), getActiveMode(), amountPaise);
        return order;
    }

    /**
     * Verifies checkout signature: HMAC_SHA256(orderId|paymentId, secret)
     */
    public boolean verifyPaymentSignature(String orderId, String paymentId, String signature) {
        return verifyPaymentSignature(orderId, paymentId, signature, null);
    }

    /**
     * Verifies checkout signature using the secret for the specified mode ("TEST" or "LIVE").
     */
    public boolean verifyPaymentSignature(String orderId, String paymentId, String signature, String modeOverride) {
        if (orderId == null || paymentId == null || signature == null) {
            return false;
        }
        try {
            KeyPair pair = resolveKeys(modeOverride);
            if (isBlank(pair.secret())) {
                return false;
            }
            JSONObject attributes = new JSONObject();
            attributes.put("razorpay_order_id", orderId);
            attributes.put("razorpay_payment_id", paymentId);
            attributes.put("razorpay_signature", signature);
            return Utils.verifyPaymentSignature(attributes, pair.secret());
        } catch (Exception e) {
            log.warn("Payment signature verification failed: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Verifies Razorpay webhook signature using X-Razorpay-Signature header.
     */
    public boolean verifyWebhookSignature(String body, String signatureHeader) {
        if (!hasWebhookSecret() || body == null || signatureHeader == null) {
            return false;
        }
        try {
            return Utils.verifyWebhookSignature(body, signatureHeader, webhookSecret);
        } catch (Exception e) {
            log.warn("Webhook signature verification failed: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Fetches payment from Razorpay API to double-check status/amount server-side.
     */
    public Payment fetchPayment(String paymentId) throws RazorpayException {
        return fetchPayment(paymentId, null);
    }

    /**
     * Fetches payment from Razorpay API using the credentials for the specified mode ("TEST" or "LIVE").
     */
    public Payment fetchPayment(String paymentId, String modeOverride) throws RazorpayException {
        return client(modeOverride).payments.fetch(paymentId);
    }

    public boolean isPaymentCaptured(Payment payment) {
        if (payment == null) return false;
        String status = payment.get("status");
        return "captured".equalsIgnoreCase(status) || "authorized".equalsIgnoreCase(status);
    }

    public BigDecimal paymentAmountInr(Payment payment) {
        if (payment == null) return BigDecimal.ZERO;
        Object amountObj = payment.get("amount");
        long paise;
        if (amountObj instanceof Number n) {
            paise = n.longValue();
        } else {
            paise = Long.parseLong(String.valueOf(amountObj));
        }
        return BigDecimal.valueOf(paise).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    public static long toPaise(BigDecimal amountInr) {
        return amountInr
            .setScale(2, RoundingMode.HALF_UP)
            .multiply(BigDecimal.valueOf(100))
            .setScale(0, RoundingMode.HALF_UP)
            .longValueExact();
    }

    /** Constant-time hex HMAC for any custom checks */
    public String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new RuntimeException("HMAC computation failed", e);
        }
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private record KeyPair(String id, String secret) {}
}

package com.rit.canteen.sales.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Singleton configuration row (id = 1) storing runtime payment gateway settings,
 * such as whether Razorpay is operating in TEST or LIVE mode.
 */
@Entity
@Table(name = "payment_gateway_config")
public class PaymentGatewayConfig {

    @Id
    private Long id = 1L;

    @Column(name = "test_mode", nullable = false)
    private boolean testMode = true;

    @Column(name = "updated_by", length = 128)
    private String updatedBy;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public PaymentGatewayConfig() {}

    public PaymentGatewayConfig(boolean testMode, String updatedBy) {
        this.id = 1L;
        this.testMode = testMode;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public boolean isTestMode() { return testMode; }
    public void setTestMode(boolean testMode) { this.testMode = testMode; }

    public String getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(String updatedBy) { this.updatedBy = updatedBy; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

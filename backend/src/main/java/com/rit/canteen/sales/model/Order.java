package com.rit.canteen.sales.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "canteen_orders", indexes = {
    @Index(name = "idx_orders_user_id", columnList = "user_id"),
    @Index(name = "idx_orders_created_at", columnList = "createdAt")
})
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String orderNumber; // Internal secure unique ID (e.g., ORD-X7Y9Z)

    @Column(nullable = true)
    private String displayOrderId; // Sequential human-readable ID (e.g., 001)

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", insertable = false, updatable = false)
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private User user;

    @Column(nullable = false)
    private BigDecimal totalAmount;

    @Column(nullable = false)
    private String status; // PENDING, COMPLETED, CANCELLED

    @Column(nullable = false)
    private String paymentMethod;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private String orderType = "STORE_ORDER"; // STORE_ORDER, QR_ORDER, MY_ORDER, etc.

    @Column(name = "is_archived", nullable = false)
    private boolean isArchived = false;

    @Column(name = "has_feedback", nullable = false)
    private boolean hasFeedback = false;

    @Column(name = "cancel_requested_at")
    private LocalDateTime cancelRequestedAt;

    @Column(name = "printed_terminal_id")
    private Long printedTerminalId;

    @Column(name = "printed_terminal_name")
    private String printedTerminalName;

    @Column(name = "printed_device_id")
    private String printedDeviceId;

    @Column(name = "printed_at")
    private LocalDateTime printedAt;

    @Column(name = "reprint_count", nullable = false, columnDefinition = "integer default 0")
    private int reprintCount = 0;

    @Column(name = "last_reprinted_at")
    private LocalDateTime lastReprintedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, fetch = FetchType.EAGER, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    public Order() {
        this.orderNumber = "ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        this.status = "PAID";
        this.createdAt = LocalDateTime.now();
        this.items = new ArrayList<>();
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (orderNumber == null) orderNumber = "ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        if (status == null) status = "PAID";
        this.isArchived = false;
        if (items != null) {
            for (OrderItem item : items) {
                item.setOrder(this);
            }
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getOrderNumber() { return orderNumber; }
    public void setOrderNumber(String orderNumber) { this.orderNumber = orderNumber; }

    public String getDisplayOrderId() { return displayOrderId; }
    public void setDisplayOrderId(String displayOrderId) { this.displayOrderId = displayOrderId; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public boolean isArchived() { return isArchived; }
    public void setArchived(boolean archived) { isArchived = archived; }

    public boolean isHasFeedback() { return hasFeedback; }
    public void setHasFeedback(boolean hasFeedback) { this.hasFeedback = hasFeedback; }

    public String getOrderType() { return orderType; }
    public void setOrderType(String orderType) { this.orderType = orderType; }

    public List<OrderItem> getItems() { return items; }
    public void setItems(List<OrderItem> items) { this.items = items; }

    public Long getPrintedTerminalId() { return printedTerminalId; }
    public void setPrintedTerminalId(Long printedTerminalId) { this.printedTerminalId = printedTerminalId; }

    public String getPrintedTerminalName() { return printedTerminalName; }
    public void setPrintedTerminalName(String printedTerminalName) { this.printedTerminalName = printedTerminalName; }

    public String getPrintedDeviceId() { return printedDeviceId; }
    public void setPrintedDeviceId(String printedDeviceId) { this.printedDeviceId = printedDeviceId; }

    public LocalDateTime getPrintedAt() { return printedAt; }
    public void setPrintedAt(LocalDateTime printedAt) { this.printedAt = printedAt; }

    public int getReprintCount() { return reprintCount; }
    public void setReprintCount(int reprintCount) { this.reprintCount = reprintCount; }

    public LocalDateTime getLastReprintedAt() { return lastReprintedAt; }
    public void setLastReprintedAt(LocalDateTime lastReprintedAt) { this.lastReprintedAt = lastReprintedAt; }

    public LocalDateTime getCancelRequestedAt() { return cancelRequestedAt; }
    public void setCancelRequestedAt(LocalDateTime cancelRequestedAt) { this.cancelRequestedAt = cancelRequestedAt; }
}

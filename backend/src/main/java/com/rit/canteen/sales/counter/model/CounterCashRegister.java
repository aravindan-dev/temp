package com.rit.canteen.sales.counter.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "counter_cash_registers")
public class CounterCashRegister {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "register_date", nullable = false, unique = true)
    private LocalDate registerDate;

    @Column(name = "opening_cash", nullable = false)
    private BigDecimal openingCash = BigDecimal.ZERO;

    @Column(name = "cash_out", nullable = false)
    private BigDecimal cashOut = BigDecimal.ZERO;

    @Column(name = "opened_by")
    private String openedBy;

    @Column(name = "notes")
    private String notes;

    @Column(name = "opened_at")
    private LocalDateTime openedAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public CounterCashRegister() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LocalDate getRegisterDate() { return registerDate; }
    public void setRegisterDate(LocalDate registerDate) { this.registerDate = registerDate; }

    public BigDecimal getOpeningCash() { return openingCash; }
    public void setOpeningCash(BigDecimal openingCash) { this.openingCash = openingCash; }

    public BigDecimal getCashOut() { return cashOut; }
    public void setCashOut(BigDecimal cashOut) { this.cashOut = cashOut; }

    public String getOpenedBy() { return openedBy; }
    public void setOpenedBy(String openedBy) { this.openedBy = openedBy; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public LocalDateTime getOpenedAt() { return openedAt; }
    public void setOpenedAt(LocalDateTime openedAt) { this.openedAt = openedAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

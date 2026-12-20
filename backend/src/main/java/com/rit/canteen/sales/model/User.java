package com.rit.canteen.sales.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDateTime;

@Entity
@Table(name = "app_users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Pattern(regexp = "^[0-9]{10}$", message = "Mobile number must be 10 digits")
    @Column(unique = true, nullable = true, length = 10)
    private String mobileNumber;

    @Column(nullable = true)
    private String name;

    @Column(nullable = true)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private String pinHash;

    @Column(name = "account_type", nullable = false)
    private String accountType = "student";

    @Column(name = "college_id", nullable = true)
    private String collegeId;

    @Column(name = "password_hash", nullable = true)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private String passwordHash;

    @Column(name = "keep_signed_in", nullable = false)
    private boolean keepSignedIn = true;

    @Column(name = "reset_code_hash", nullable = true)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private String resetCodeHash;

    @Column(name = "reset_code_expires_at", nullable = true)
    private java.time.OffsetDateTime resetCodeExpiresAt;

    @Column(nullable = false)
    private boolean isLoggedIn = false;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @Column(nullable = false)
    private java.math.BigDecimal ritzTokenBalance = java.math.BigDecimal.ZERO;

    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean isSuspended = false;

    @Column(unique = true, nullable = true)
    private String email;

    @Column(nullable = true)
    private String membership;

    @Column(nullable = true)
    private LocalDateTime lastLoginAt;

    public User() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getMobileNumber() { return mobileNumber; }
    public void setMobileNumber(String mobileNumber) { this.mobileNumber = mobileNumber; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public java.math.BigDecimal getRitzTokenBalance() { return ritzTokenBalance; }
    public void setRitzTokenBalance(java.math.BigDecimal ritzTokenBalance) { this.ritzTokenBalance = ritzTokenBalance; }

    public boolean isSuspended() { return isSuspended; }
    public void setSuspended(boolean suspended) { isSuspended = suspended; }

    public String getPinHash() { return pinHash; }
    public void setPinHash(String pinHash) { this.pinHash = pinHash; }

    public boolean isLoggedIn() { return isLoggedIn; }
    public void setLoggedIn(boolean loggedIn) { isLoggedIn = loggedIn; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public LocalDateTime getLastLoginAt() { return lastLoginAt; }
    public void setLastLoginAt(LocalDateTime lastLoginAt) { this.lastLoginAt = lastLoginAt; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getMembership() { return membership; }
    public void setMembership(String membership) { this.membership = membership; }

    public String getAccountType() { return accountType; }
    public void setAccountType(String accountType) { this.accountType = accountType; }

    public String getCollegeId() { return collegeId; }
    public void setCollegeId(String collegeId) { this.collegeId = collegeId; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public boolean isKeepSignedIn() { return keepSignedIn; }
    public void setKeepSignedIn(boolean keepSignedIn) { this.keepSignedIn = keepSignedIn; }

    public String getResetCodeHash() { return resetCodeHash; }
    public void setResetCodeHash(String resetCodeHash) { this.resetCodeHash = resetCodeHash; }

    public java.time.OffsetDateTime getResetCodeExpiresAt() { return resetCodeExpiresAt; }
    public void setResetCodeExpiresAt(java.time.OffsetDateTime resetCodeExpiresAt) { this.resetCodeExpiresAt = resetCodeExpiresAt; }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

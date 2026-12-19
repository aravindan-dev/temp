package com.rit.canteen.sales.controller;

import com.rit.canteen.sales.model.CouponCode;
import com.rit.canteen.sales.repository.CouponRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import io.jsonwebtoken.Claims;

@RestController
@RequestMapping("/api/coupons")
public class CouponController {

    @Autowired
    private CouponRepository couponRepository;

    @Autowired
    private com.rit.canteen.sales.repository.CouponRedemptionRepository redemptionRepository;

    @Autowired
    private com.rit.canteen.sales.service.TokenService tokenService;

    // ── PUBLIC (authenticated): any logged-in user can redeem ──────────────

    @GetMapping
    public List<CouponCode> getAllCoupons() {
        // Return all coupons sorted by newest first
        return couponRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "id"));
    }

    @PostMapping("/redeem")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> redeemCoupon(@RequestBody Map<String, Object> request) {
        String code = ((String) request.get("code")).toUpperCase().trim();
        Long userId = Long.valueOf(request.get("userId").toString());

        if (!canAccessUser(userId)) {
            return ResponseEntity.status(403).body(Map.of("success", false, "message", "Access denied"));
        }

        Optional<CouponCode> couponOpt = couponRepository.findByCode(code);
        if (couponOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "Invalid coupon code"));
        }

        CouponCode coupon = couponOpt.get();

        if (!coupon.getIsActive()) {
            return ResponseEntity.status(400).body(Map.of("success", false, "message", "Coupon is currently inactive"));
        }
        if (coupon.getExpiryDate() != null && java.time.LocalDateTime.now().isAfter(coupon.getExpiryDate())) {
            return ResponseEntity.status(400).body(Map.of("success", false, "message", "Coupon has expired"));
        }

        // Check if user has already redeemed this coupon
        if (redemptionRepository.existsByUserIdAndCouponId(userId, coupon.getId())) {
            return ResponseEntity.status(400).body(Map.of("success", false, "message", "You have already redeemed this coupon code"));
        }

        if (coupon.getCurrentClaims() >= coupon.getMaxClaims()) {
            return ResponseEntity.status(400).body(Map.of("success", false, "message", "Coupon claim limit reached"));
        }

        try {
            // Record redemption
            redemptionRepository.save(new com.rit.canteen.sales.model.CouponRedemption(userId, coupon.getId()));

            // Atomically increment claim counter
            coupon.setCurrentClaims(coupon.getCurrentClaims() + 1);
            couponRepository.save(coupon);

            // Credit tokens
            tokenService.topUp(userId, coupon.getRewardAmount(), "COUPON-" + code);

            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Successfully redeemed " + coupon.getRewardAmount() + " Ritz tokens!",
                "rewardAmount", coupon.getRewardAmount()
            ));
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            return ResponseEntity.status(400).body(Map.of("success", false, "message", "You have already redeemed this coupon code"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("success", false, "message", "Redemption failed: " + e.getMessage()));
        }
    }

    // ── STAFF/MASTER ONLY: coupon management ──────────────────────────────

    @PostMapping
    public ResponseEntity<?> createCoupon(@RequestBody CouponCode coupon) {
        if (coupon.getCode() == null || coupon.getCode().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Coupon code is required"));
        }
        String cleanCode = coupon.getCode().trim().toUpperCase();
        coupon.setCode(cleanCode);

        if (couponRepository.findByCode(cleanCode).isPresent()) {
            return ResponseEntity.status(409).body(Map.of("message", "Coupon code '" + cleanCode + "' already exists"));
        }

        if (coupon.getRewardAmount() == null || coupon.getRewardAmount().compareTo(java.math.BigDecimal.ZERO) <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Reward amount must be greater than 0"));
        }

        if (coupon.getMaxClaims() == null || coupon.getMaxClaims() <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Max claims must be at least 1"));
        }

        if (coupon.getExpiryDate() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Expiry date is required"));
        }

        if (coupon.getCurrentClaims() == null) {
            coupon.setCurrentClaims(0);
        }
        if (coupon.getIsActive() == null) {
            coupon.setIsActive(true);
        }
        if (coupon.getCreatedAt() == null) {
            coupon.setCreatedAt(java.time.LocalDateTime.now());
        }

        CouponCode saved = couponRepository.save(coupon);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCoupon(@PathVariable Long id) {
        couponRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<?> toggleStatus(@PathVariable Long id) {
        Optional<CouponCode> couponOpt = couponRepository.findById(id);
        if (couponOpt.isPresent()) {
            CouponCode coupon = couponOpt.get();
            coupon.setIsActive(!coupon.getIsActive());
            return ResponseEntity.ok(couponRepository.save(coupon));
        }
        return ResponseEntity.notFound().build();
    }

    private boolean canAccessUser(Long targetUserId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return false;

        if (auth.getDetails() instanceof Claims claims) {
            String role = (String) claims.get("role");
            // Staff roles can access anyone
            if ("MASTER".equals(role) || "MANAGER".equals(role) || "STAFF".equals(role)) return true;
            // Customers can only access themselves
            Object uid = claims.get("userId");
            if (uid != null) {
                Long tokenUserId = uid instanceof Integer ? ((Integer) uid).longValue() : (Long) uid;
                return tokenUserId.equals(targetUserId);
            }
        }
        return false;
    }
}

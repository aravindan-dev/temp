package com.rit.canteen.sales.controller;

import com.rit.canteen.sales.service.RazorpayService;
import io.jsonwebtoken.Claims;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Admin endpoints for inspecting and toggling the Razorpay payment gateway mode (TEST vs LIVE).
 * Protected by Spring Security (/api/** requires MASTER/MANAGER/STAFF/OPERATOR; mutating mode requires MASTER or MANAGER).
 */
@RestController
@RequestMapping("/api/admin/payments")
public class PaymentGatewayAdminController {

    @Autowired
    private RazorpayService razorpayService;

    @GetMapping("/gateway")
    public ResponseEntity<Map<String, Object>> getGatewayStatus() {
        return ResponseEntity.ok(razorpayService.getGatewayStatus());
    }

    @PutMapping("/gateway/mode")
    public ResponseEntity<?> updateGatewayMode(@RequestBody Map<String, Object> body) {
        if (!hasAdminPrivilege()) {
            return ResponseEntity.status(403).body(Map.of(
                "success", false,
                "message", "Only MASTER or MANAGER administrators can switch payment gateway mode."
            ));
        }

        Object rawTestMode = body.get("testMode");
        if (rawTestMode == null) {
            return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "message", "testMode (boolean) is required"
            ));
        }

        boolean enableTestMode;
        if (rawTestMode instanceof Boolean b) {
            enableTestMode = b;
        } else {
            String s = rawTestMode.toString().trim().toLowerCase();
            if ("true".equals(s)) {
                enableTestMode = true;
            } else if ("false".equals(s)) {
                enableTestMode = false;
            } else {
                return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "testMode must be a boolean"
                ));
            }
        }

        try {
            String actor = currentActor();
            Map<String, Object> status = razorpayService.setTestMode(enableTestMode, actor);
            return ResponseEntity.ok(status);
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "message", e.getMessage()
            ));
        }
    }

    private boolean hasAdminPrivilege() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return false;
        return auth.getAuthorities().stream().anyMatch(a -> {
            String r = a.getAuthority();
            return "ROLE_MASTER".equals(r) || "ROLE_MANAGER".equals(r);
        });
    }

    private String currentActor() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            if (auth.getDetails() instanceof Claims claims && claims.getSubject() != null) {
                return claims.getSubject();
            }
            if (auth.getName() != null) {
                return auth.getName();
            }
        }
        return "admin";
    }
}

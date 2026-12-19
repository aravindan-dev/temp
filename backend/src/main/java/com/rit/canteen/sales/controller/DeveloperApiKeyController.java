package com.rit.canteen.sales.controller;

import com.rit.canteen.sales.model.DeveloperApiKey;
import com.rit.canteen.sales.service.DeveloperApiKeyService;
import io.jsonwebtoken.Claims;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import com.rit.canteen.sales.model.DeveloperApiLog;
import com.rit.canteen.sales.repository.DeveloperApiLogRepository;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/developer-keys")
public class DeveloperApiKeyController {

    @Autowired
    private DeveloperApiKeyService keyService;

    @Autowired
    private DeveloperApiLogRepository logRepository;

    @GetMapping("/logs")
    public ResponseEntity<?> listLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        UserContext context = getUserContext();
        if (context == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(
                page, size, org.springframework.data.domain.Sort.by("timestamp").descending());
        org.springframework.data.domain.Page<DeveloperApiLog> logPage = logRepository.findByUserIdAndUserType(
                context.userId, context.userType, pageable);
        return ResponseEntity.ok(Map.of(
                "content", logPage.getContent(),
                "currentPage", logPage.getNumber(),
                "totalItems", logPage.getTotalElements(),
                "totalPages", logPage.getTotalPages(),
                "pageSize", logPage.getSize()
        ));
    }

    @GetMapping
    public ResponseEntity<?> listKeys() {
        UserContext context = getUserContext();
        if (context == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        List<DeveloperApiKey> keys = keyService.getKeysForUser(context.userId, context.userType);
        return ResponseEntity.ok(keys);
    }

    @PostMapping
    public ResponseEntity<?> createKey(@RequestBody Map<String, Object> body) {
        UserContext context = getUserContext();
        if (context == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        String name = body.containsKey("name") && body.get("name") != null 
                ? body.get("name").toString() 
                : "My API Key";
        
        boolean writeAccess = false;
        String permissions = "";

        if ("SYSTEM".equalsIgnoreCase(context.userType)) {
            Object writeVal = body.get("writeAccess");
            if (writeVal instanceof Boolean) {
                writeAccess = (Boolean) writeVal;
            } else if (writeVal != null) {
                writeAccess = Boolean.parseBoolean(writeVal.toString());
            }
            permissions = body.containsKey("permissions") && body.get("permissions") != null 
                    ? body.get("permissions").toString() 
                    : "";
        } else {
            permissions = "READ_PRODUCTS,READ_STALLS,READ_ORDERS,READ_WALLETS";
        }

        Long appId = null;
        if (body.containsKey("appId") && body.get("appId") != null) {
            try {
                appId = Long.valueOf(body.get("appId").toString());
            } catch (NumberFormatException e) {
                // ignore
            }
        }

        try {
            DeveloperApiKey newKey = keyService.createKey(context.userId, context.userType, context.identifier, name, writeAccess, permissions, appId);
            return ResponseEntity.status(201).body(newKey);
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteKey(@PathVariable Long id) {
        UserContext context = getUserContext();
        if (context == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        try {
            keyService.deleteKey(id, context.userId, context.userType);
            return ResponseEntity.ok(Map.of("success", true, "message", "API Key revoked successfully"));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        }
    }

    // ── Helper UserContext parser ──────────────────────────────────────────
    
    private UserContext getUserContext() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;

        if (auth.getDetails() instanceof Claims claims) {
            Long userId;
            Object uid = claims.get("userId");
            if (uid instanceof Integer) {
                userId = ((Integer) uid).longValue();
            } else if (uid instanceof Long) {
                userId = (Long) uid;
            } else if (uid != null) {
                userId = Long.valueOf(uid.toString());
            } else {
                return null;
            }

            String type = (String) claims.get("type");
            String userType = "customer".equals(type) ? "CUSTOMER" : "SYSTEM";
            String identifier = claims.getSubject();

            return new UserContext(userId, userType, identifier);
        }
        return null;
    }

    private static class UserContext {
        final Long userId;
        final String userType;
        final String identifier;

        UserContext(Long userId, String userType, String identifier) {
            this.userId = userId;
            this.userType = userType;
            this.identifier = identifier;
        }
    }
}

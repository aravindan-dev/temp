package com.rit.canteen.sales.controller;

import com.rit.canteen.sales.model.DeveloperApp;
import com.rit.canteen.sales.repository.DeveloperAppRepository;
import com.rit.canteen.sales.repository.DeveloperApiKeyRepository;
import io.jsonwebtoken.Claims;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/developer-apps")
public class DeveloperAppController {

    @Autowired
    private DeveloperAppRepository appRepository;

    @Autowired
    private DeveloperApiKeyRepository keyRepository;

    @GetMapping
    public ResponseEntity<?> listApps() {
        UserContext context = getUserContext();
        if (context == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        List<DeveloperApp> apps = appRepository.findByUserIdAndUserType(context.userId, context.userType);
        return ResponseEntity.ok(apps);
    }

    @PostMapping
    public ResponseEntity<?> createApp(@RequestBody Map<String, Object> body) {
        UserContext context = getUserContext();
        if (context == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        String name = body.containsKey("name") && body.get("name") != null 
                ? body.get("name").toString() 
                : "";
        String description = body.containsKey("description") && body.get("description") != null 
                ? body.get("description").toString() 
                : "";

        if (name.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "App name is required"));
        }

        DeveloperApp app = new DeveloperApp();
        app.setName(name);
        app.setDescription(description);
        app.setUserId(context.userId);
        app.setUserType(context.userType);
        app.setOwnerIdentifier(context.identifier);

        DeveloperApp saved = appRepository.save(app);
        return ResponseEntity.status(201).body(saved);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteApp(@PathVariable Long id) {
        UserContext context = getUserContext();
        if (context == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        Optional<DeveloperApp> appOpt = appRepository.findById(id);
        if (appOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        DeveloperApp app = appOpt.get();
        if (!app.getUserId().equals(context.userId) || !app.getUserType().equals(context.userType)) {
            return ResponseEntity.status(403).body(Map.of("error", "Unauthorized to delete this App"));
        }

        // Delete keys associated with this App first
        keyRepository.deleteByAppId(id);
        appRepository.delete(app);

        return ResponseEntity.ok(Map.of("success", true, "message", "App and its keys deleted successfully"));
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

package com.rit.canteen.sales.controller;

import com.rit.canteen.sales.model.GoogleSheetsBackupConfig;
import com.rit.canteen.sales.service.GoogleSheetsBackupService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/backup/google")
public class GoogleSheetsBackupController {

    @Autowired
    private GoogleSheetsBackupService backupService;

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        GoogleSheetsBackupConfig config = backupService.getConfig();
        String warning = backupService.getCredentialWarning();
        return ResponseEntity.ok(Map.of(
                "config", config,
                "isSyncing", backupService.isSyncingNow(),
                "hasServiceAccount", backupService.hasServiceAccountConfigured(),
                "credentialWarning", warning != null ? warning : ""
        ));
    }

    @PostMapping("/start")
    public ResponseEntity<Map<String, Object>> startBackup() {
        if (backupService.isSyncingNow()) {
            return ResponseEntity.badRequest().body(Map.of("message", "A backup process is already running."));
        }
        backupService.triggerBackupAsync(false);
        return ResponseEntity.ok(Map.of("message", "Incremental backup started successfully."));
    }

    @PostMapping("/full")
    public ResponseEntity<Map<String, Object>> startFullBackup() {
        if (backupService.isSyncingNow()) {
            return ResponseEntity.badRequest().body(Map.of("message", "A backup process is already running."));
        }
        backupService.triggerBackupAsync(true);
        return ResponseEntity.ok(Map.of("message", "Full backup started successfully."));
    }

    @PostMapping("/interval")
    public ResponseEntity<Map<String, Object>> updateInterval(@RequestParam String interval) {
        if (!"OFF".equalsIgnoreCase(interval) &&
            !"DAILY".equalsIgnoreCase(interval) &&
            !"WEEKLY".equalsIgnoreCase(interval) &&
            !"MONTHLY".equalsIgnoreCase(interval)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid interval. Allowed values: OFF, DAILY, WEEKLY, MONTHLY"));
        }
        GoogleSheetsBackupConfig updated = backupService.updateInterval(interval);
        return ResponseEntity.ok(Map.of(
                "message", "Backup interval updated successfully to " + interval,
                "config", updated
        ));
    }
}

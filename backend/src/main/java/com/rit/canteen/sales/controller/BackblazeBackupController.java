package com.rit.canteen.sales.controller;

import com.rit.canteen.sales.service.BackblazeBackupService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.io.IOException;
import jakarta.servlet.http.HttpServletResponse;

@RestController
@RequestMapping("/api/admin/backup/b2")
public class BackblazeBackupController {

    @Autowired
    private BackblazeBackupService b2Service;

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        return ResponseEntity.ok(b2Service.getStatus());
    }

    @GetMapping("/files")
    public ResponseEntity<List<Map<String, Object>>> getFiles() {
        return ResponseEntity.ok(b2Service.getBackupFiles());
    }

    @PostMapping("/start")
    public ResponseEntity<Map<String, Object>> triggerBackup() {
        b2Service.triggerBackupAsync();
        return ResponseEntity.ok(Map.of("message", "3-Day Backblaze B2 backup started successfully."));
    }

    @PostMapping("/interval")
    public ResponseEntity<Map<String, Object>> updateInterval(@RequestParam String interval) {
        String updated = b2Service.updateInterval(interval);
        return ResponseEntity.ok(Map.of(
                "message", "Backup schedule updated to " + updated,
                "interval", updated
        ));
    }

    @DeleteMapping("/clear")
    public ResponseEntity<Map<String, Object>> clearAllBackups() {
        b2Service.clearAllBackups();
        return ResponseEntity.ok(Map.of("message", "All cloud backups have been permanently deleted, storage is cleared."));
    }

    @GetMapping("/download")
    public void downloadFile(@RequestParam String fileName, HttpServletResponse response) throws IOException {
        if (fileName.endsWith(".zip")) {
            response.setContentType("application/zip");
        } else {
            response.setContentType("text/csv");
        }
        response.setHeader("Content-Disposition", "attachment; filename=\"" + fileName + "\"");
        b2Service.downloadBackupFile(fileName, response.getOutputStream());
    }
}

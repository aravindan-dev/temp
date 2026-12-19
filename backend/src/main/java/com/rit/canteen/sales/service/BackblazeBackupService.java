package com.rit.canteen.sales.service;

import org.springframework.stereotype.Service;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.*;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class BackblazeBackupService {

    private static final String B2_KEY_ID = "0056d4447be6b4a0000000001";
    private static final String B2_APPLICATION_KEY = "K005oGFqDH1Mo7BxUJqZ4JTa2IdzDT4";
    private static final String B2_BUCKET_NAME = "Tillo-Canteen-Backup";
    
    private String backupInterval = "3DAYS";
    private LocalDateTime lastBackupTime = null;
    private boolean isSyncing = false;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public Map<String, Object> getStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("bucketName", B2_BUCKET_NAME);
        status.put("backupInterval", backupInterval);
        status.put("lastBackupTime", lastBackupTime != null ? lastBackupTime.toString() : "Never");
        status.put("isSyncing", isSyncing);
        status.put("storageTier", "10 GB Free Tier (Backblaze B2)");
        return status;
    }

    public String updateInterval(String interval) {
        this.backupInterval = interval.toUpperCase();
        return this.backupInterval;
    }

    public synchronized void triggerBackupAsync() {
        if (isSyncing) return;
        isSyncing = true;

        new Thread(() -> {
            try {
                String projectRoot = System.getProperty("user.dir");
                File scriptFile = new File(projectRoot, "backup_tillo.py");
                if (!scriptFile.exists()) {
                    scriptFile = new File(projectRoot, "../backup_tillo.py");
                }

                String lastBackupStr = "1970-01-01 00:00:00";
                if (this.lastBackupTime != null) {
                    lastBackupStr = this.lastBackupTime.format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
                }
                
                ProcessBuilder pb = new ProcessBuilder("python3", scriptFile.getAbsolutePath(), lastBackupStr);
                pb.redirectErrorStream(true);
                Process process = pb.start();
                
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        System.out.println("[B2 BACKUP LOG] " + line);
                    }
                }
                process.waitFor();
                this.lastBackupTime = LocalDateTime.now();
            } catch (Exception e) {
                System.err.println("Error running backup script: " + e.getMessage());
            } finally {
                isSyncing = false;
            }
        }).start();
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getBackupFiles() {
        List<Map<String, Object>> fileList = new ArrayList<>();
        try {
            // 1. Authorize Account
            String authStr = B2_KEY_ID + ":" + B2_APPLICATION_KEY;
            String base64Auth = Base64.getEncoder().encodeToString(authStr.getBytes(StandardCharsets.UTF_8));
            
            URL authUrl = new URL("https://api.backblazeb2.com/b2api/v2/b2_authorize_account");
            HttpURLConnection authConn = (HttpURLConnection) authUrl.openConnection();
            authConn.setRequestMethod("GET");
            authConn.setRequestProperty("Authorization", "Basic " + base64Auth);
            
            if (authConn.getResponseCode() != 200) {
                return fileList;
            }
            
            Map<String, Object> authResp = objectMapper.readValue(authConn.getInputStream(), Map.class);
            String apiUrl = (String) authResp.get("apiUrl");
            String authToken = (String) authResp.get("authorizationToken");
            String accountId = (String) authResp.get("accountId");
            String downloadUrl = (String) authResp.get("downloadUrl");

            // 2. List Buckets to get Bucket ID
            URL bucketUrl = new URL(apiUrl + "/b2api/v2/b2_list_buckets");
            HttpURLConnection bucketConn = (HttpURLConnection) bucketUrl.openConnection();
            bucketConn.setRequestMethod("POST");
            bucketConn.setRequestProperty("Authorization", authToken);
            bucketConn.setRequestProperty("Content-Type", "application/json");
            bucketConn.setDoOutput(true);
            
            Map<String, String> bucketReq = Map.of("accountId", accountId);
            objectMapper.writeValue(bucketConn.getOutputStream(), bucketReq);

            Map<String, Object> bucketResp = objectMapper.readValue(bucketConn.getInputStream(), Map.class);
            List<Map<String, Object>> buckets = (List<Map<String, Object>>) bucketResp.get("buckets");
            String bucketId = null;
            if (buckets != null && !buckets.isEmpty()) {
                for (Map<String, Object> b : buckets) {
                    if (B2_BUCKET_NAME.equalsIgnoreCase((String) b.get("bucketName"))) {
                        bucketId = (String) b.get("bucketId");
                        break;
                    }
                }
                if (bucketId == null) {
                    bucketId = (String) buckets.get(0).get("bucketId");
                }
            }

            if (bucketId == null) return fileList;

            // 3. List File Names
            URL listFilesUrl = new URL(apiUrl + "/b2api/v2/b2_list_file_names");
            HttpURLConnection listConn = (HttpURLConnection) listFilesUrl.openConnection();
            listConn.setRequestMethod("POST");
            listConn.setRequestProperty("Authorization", authToken);
            listConn.setRequestProperty("Content-Type", "application/json");
            listConn.setDoOutput(true);

            Map<String, Object> listReq = Map.of("bucketId", bucketId, "maxFileCount", 100);
            objectMapper.writeValue(listConn.getOutputStream(), listReq);

            Map<String, Object> listResp = objectMapper.readValue(listConn.getInputStream(), Map.class);
            List<Map<String, Object>> files = (List<Map<String, Object>>) listResp.get("files");

            if (files != null) {
                for (Map<String, Object> f : files) {
                    String fileName = (String) f.get("fileName");
                    Long size = ((Number) f.get("contentLength")).longValue();
                    Long uploadTimestamp = ((Number) f.get("uploadTimestamp")).longValue();
                    String fileId = (String) f.get("fileId");

                    String directDownloadLink = downloadUrl + "/file/" + B2_BUCKET_NAME + "/" + fileName;

                    Map<String, Object> fileMeta = new HashMap<>();
                    fileMeta.put("fileId", fileId);
                    fileMeta.put("fileName", fileName);
                    fileMeta.put("sizeBytes", size);
                    fileMeta.put("uploadTimestamp", uploadTimestamp);
                    fileMeta.put("downloadUrl", directDownloadLink);
                    String type = "Data Dump";
                    if (fileName.contains("tillo_backup")) type = "System Backup";
                    else if (fileName.contains("users_wallets")) type = "User Wallets";
                    else if (fileName.contains("token_transactions")) type = "Token Transactions";
                    else if (fileName.contains("canteen_orders")) type = "Canteen Orders";
                    else if (fileName.contains("counter_orders")) type = "Counter Orders";
                    else if (fileName.contains("products_menu")) type = "Food Menu";
                    else if (fileName.contains("stalls")) type = "Stalls";
                    else if (fileName.contains("terminals")) type = "Terminals";
                    fileMeta.put("type", type);
                    
                    fileList.add(fileMeta);
                }
            }
        } catch (Exception e) {
            System.err.println("Failed to fetch files from Backblaze B2: " + e.getMessage());
        }

        // Sort descending by upload timestamp
        fileList.sort((a, b) -> Long.compare((Long) b.get("uploadTimestamp"), (Long) a.get("uploadTimestamp")));
        return fileList;
    }

    @SuppressWarnings("unchecked")
    public synchronized void clearAllBackups() {
        try {
            // 1. Authorize Account
            String authStr = B2_KEY_ID + ":" + B2_APPLICATION_KEY;
            String base64Auth = Base64.getEncoder().encodeToString(authStr.getBytes(StandardCharsets.UTF_8));
            
            URL authUrl = new URL("https://api.backblazeb2.com/b2api/v2/b2_authorize_account");
            HttpURLConnection authConn = (HttpURLConnection) authUrl.openConnection();
            authConn.setRequestMethod("GET");
            authConn.setRequestProperty("Authorization", "Basic " + base64Auth);
            
            if (authConn.getResponseCode() != 200) {
                throw new RuntimeException("Authorization failed with Backblaze B2");
            }
            
            Map<String, Object> authResp = objectMapper.readValue(authConn.getInputStream(), Map.class);
            String apiUrl = (String) authResp.get("apiUrl");
            String authToken = (String) authResp.get("authorizationToken");
            String accountId = (String) authResp.get("accountId");

            // 2. List Buckets to get Bucket ID
            URL bucketUrl = new URL(apiUrl + "/b2api/v2/b2_list_buckets");
            HttpURLConnection bucketConn = (HttpURLConnection) bucketUrl.openConnection();
            bucketConn.setRequestMethod("POST");
            bucketConn.setRequestProperty("Authorization", authToken);
            bucketConn.setRequestProperty("Content-Type", "application/json");
            bucketConn.setDoOutput(true);
            
            Map<String, String> bucketReq = Map.of("accountId", accountId);
            objectMapper.writeValue(bucketConn.getOutputStream(), bucketReq);

            Map<String, Object> bucketResp = objectMapper.readValue(bucketConn.getInputStream(), Map.class);
            List<Map<String, Object>> buckets = (List<Map<String, Object>>) bucketResp.get("buckets");
            String bucketId = null;
            if (buckets != null && !buckets.isEmpty()) {
                for (Map<String, Object> b : buckets) {
                    if (B2_BUCKET_NAME.equalsIgnoreCase((String) b.get("bucketName"))) {
                        bucketId = (String) b.get("bucketId");
                        break;
                    }
                }
            }

            if (bucketId == null) throw new RuntimeException("Bucket not found");

            // 3. List File Names to get all files
            URL listFilesUrl = new URL(apiUrl + "/b2api/v2/b2_list_file_names");
            HttpURLConnection listConn = (HttpURLConnection) listFilesUrl.openConnection();
            listConn.setRequestMethod("POST");
            listConn.setRequestProperty("Authorization", authToken);
            listConn.setRequestProperty("Content-Type", "application/json");
            listConn.setDoOutput(true);

            Map<String, Object> listReq = Map.of("bucketId", bucketId, "maxFileCount", 1000);
            objectMapper.writeValue(listConn.getOutputStream(), listReq);

            Map<String, Object> listResp = objectMapper.readValue(listConn.getInputStream(), Map.class);
            List<Map<String, Object>> files = (List<Map<String, Object>>) listResp.get("files");

            if (files != null) {
                for (Map<String, Object> f : files) {
                    String fileName = (String) f.get("fileName");
                    String fileId = (String) f.get("fileId");

                    // Delete the file version
                    URL deleteUrl = new URL(apiUrl + "/b2api/v2/b2_delete_file_version");
                    HttpURLConnection deleteConn = (HttpURLConnection) deleteUrl.openConnection();
                    deleteConn.setRequestMethod("POST");
                    deleteConn.setRequestProperty("Authorization", authToken);
                    deleteConn.setRequestProperty("Content-Type", "application/json");
                    deleteConn.setDoOutput(true);

                    Map<String, String> deleteReq = Map.of("fileName", fileName, "fileId", fileId);
                    objectMapper.writeValue(deleteConn.getOutputStream(), deleteReq);

                    // Read response to ensure it was processed
                    if (deleteConn.getResponseCode() == 200) {
                        System.out.println("[B2 BACKUP LOG] Deleted file: " + fileName);
                    } else {
                        System.err.println("[B2 BACKUP LOG] Failed to delete file: " + fileName);
                    }
                }
            }
        } catch (Exception e) {
            throw new RuntimeException("Failed to erase Backblaze backups: " + e.getMessage(), e);
        }
    }

    @SuppressWarnings("unchecked")
    public void downloadBackupFile(String fileName, OutputStream out) {
        try {
            // 1. Authorize Account
            String authStr = B2_KEY_ID + ":" + B2_APPLICATION_KEY;
            String base64Auth = Base64.getEncoder().encodeToString(authStr.getBytes(StandardCharsets.UTF_8));
            
            URL authUrl = new URL("https://api.backblazeb2.com/b2api/v2/b2_authorize_account");
            HttpURLConnection authConn = (HttpURLConnection) authUrl.openConnection();
            authConn.setRequestMethod("GET");
            authConn.setRequestProperty("Authorization", "Basic " + base64Auth);
            
            if (authConn.getResponseCode() != 200) {
                throw new RuntimeException("Authorization failed with Backblaze B2");
            }
            
            Map<String, Object> authResp = objectMapper.readValue(authConn.getInputStream(), Map.class);
            String downloadUrl = (String) authResp.get("downloadUrl");
            String authToken = (String) authResp.get("authorizationToken");

            // 2. Download File
            URL fileUrl = new URL(downloadUrl + "/file/" + B2_BUCKET_NAME + "/" + fileName);
            HttpURLConnection fileConn = (HttpURLConnection) fileUrl.openConnection();
            fileConn.setRequestMethod("GET");
            fileConn.setRequestProperty("Authorization", authToken);

            if (fileConn.getResponseCode() != 200) {
                throw new RuntimeException("Failed to download file from B2, HTTP code: " + fileConn.getResponseCode());
            }

            try (InputStream in = fileConn.getInputStream()) {
                byte[] buffer = new byte[4096];
                int bytesRead;
                while ((bytesRead = in.read(buffer)) != -1) {
                    out.write(buffer, 0, bytesRead);
                }
            }
        } catch (Exception e) {
            throw new RuntimeException("Failed to download file from Backblaze B2: " + e.getMessage(), e);
        }
    }

    @org.springframework.scheduling.annotation.Scheduled(cron = "0 0 1 * * *")
    public void scheduledBackup() {
        if ("OFF".equalsIgnoreCase(backupInterval)) {
            return;
        }
        
        LocalDateTime now = LocalDateTime.now();
        boolean shouldBackup = false;
        
        if ("3DAYS".equalsIgnoreCase(backupInterval)) {
            if (lastBackupTime == null || lastBackupTime.plusDays(3).isBefore(now)) {
                shouldBackup = true;
            }
        } else if ("WEEKLY".equalsIgnoreCase(backupInterval)) {
            if (lastBackupTime == null || lastBackupTime.plusWeeks(1).isBefore(now)) {
                shouldBackup = true;
            }
        } else if ("MONTHLY".equalsIgnoreCase(backupInterval)) {
            if (lastBackupTime == null || lastBackupTime.plusMonths(1).isBefore(now)) {
                shouldBackup = true;
            }
        }
        
        if (shouldBackup) {
            System.out.println("[B2 BACKUP] Running scheduled backup for interval: " + backupInterval);
            triggerBackupAsync();
        }
    }
}

package com.rit.canteen.sales.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "google_sheets_backup_config")
public class GoogleSheetsBackupConfig {

    @Id
    private Long id = 1L;

    @Column(nullable = false)
    private String backupInterval = "OFF"; // OFF, DAILY, WEEKLY, MONTHLY

    @Column
    private LocalDateTime lastBackupTime;

    @Column
    private LocalDateTime lastSuccessfulSync;

    @Column(nullable = false)
    private int recordsSynced = 0;

    @Column(nullable = false)
    private int failedRecords = 0;

    @Column(columnDefinition = "TEXT")
    private String errorLog;

    public GoogleSheetsBackupConfig() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getBackupInterval() { return backupInterval; }
    public void setBackupInterval(String backupInterval) { this.backupInterval = backupInterval; }

    public LocalDateTime getLastBackupTime() { return lastBackupTime; }
    public void setLastBackupTime(LocalDateTime lastBackupTime) { this.lastBackupTime = lastBackupTime; }

    public LocalDateTime getLastSuccessfulSync() { return lastSuccessfulSync; }
    public void setLastSuccessfulSync(LocalDateTime lastSuccessfulSync) { this.lastSuccessfulSync = lastSuccessfulSync; }

    public int getRecordsSynced() { return recordsSynced; }
    public void setRecordsSynced(int recordsSynced) { this.recordsSynced = recordsSynced; }

    public int getFailedRecords() { return failedRecords; }
    public void setFailedRecords(int failedRecords) { this.failedRecords = failedRecords; }

    public String getErrorLog() { return errorLog; }
    public void setErrorLog(String errorLog) { this.errorLog = errorLog; }
}

# Google Sheets Backup Integration Specification for Tillo POS

## Objective

Implement an automatic backup system that synchronizes Tillo POS data to
Google Sheets using the Google Sheets API.

## Goals

-   Automatic backups
-   Manual backup option
-   Incremental synchronization
-   Retry on failures
-   Detailed logging
-   Secure credential handling

------------------------------------------------------------------------

# Architecture

    PostgreSQL
         │
         ▼
     Backup Service
         │
    Transform Records
         │
         ▼
    Google Sheets API
         │
         ▼
    Google Spreadsheet

------------------------------------------------------------------------

# Spreadsheet Structure

Create one spreadsheet named:

`Tillo POS Backup`

Each database table must have its own worksheet.

Example:

-   Customers
-   Products
-   Categories
-   Orders
-   OrderItems
-   Payments
-   Users
-   Inventory
-   Settings
-   AuditLogs

Each sheet:

-   Row 1 = column names
-   One database row = one spreadsheet row

------------------------------------------------------------------------

# Authentication

Use a Google Cloud Service Account.

Store credentials outside source control.

Environment variables:

    GOOGLE_SERVICE_ACCOUNT_JSON=/path/service-account.json
    GOOGLE_SHEET_ID=<1-TPYhtmg3qXSANnG37PD6FVnjVdjWcFrp7xmG_QI-64>

Share the spreadsheet with the service account email as **Editor**.

------------------------------------------------------------------------

# Required Libraries

## Java (Spring Boot)

    com.google.api-client
    com.google.oauth-client
    com.google.http-client-gson
    com.google.apis:google-api-services-sheets:v4

------------------------------------------------------------------------

# Backup Service

Create a dedicated service:

    GoogleSheetsBackupService

Responsibilities:

-   Authenticate
-   Create sheets if missing
-   Read headers
-   Insert rows
-   Update rows
-   Batch writes
-   Retry failed requests
-   Log operations

------------------------------------------------------------------------

# Sync Strategy

Each table should contain a primary key.

Algorithm:

1.  Read database records.
2.  Read existing sheet.
3.  Map rows by primary key.
4.  Insert missing rows.
5.  Update changed rows.
6.  Never duplicate records.

Maintain:

    last_backup_time
    last_successful_sync

------------------------------------------------------------------------

# Batch Updates

Use batch operations.

Recommended batch size:

    200-500 rows/request

Avoid one API request per record.

------------------------------------------------------------------------

# Scheduler

Create scheduled backups.

Default:

    Every 15 minutes

Also expose:

    POST /api/admin/backup/google/start
    POST /api/admin/backup/google/full
    GET  /api/admin/backup/google/status

------------------------------------------------------------------------

# Manual Backup

Admin dashboard should include:

-   Backup Now
-   Last Backup
-   Last Success
-   Records Synced
-   Failed Records
-   Error Log

------------------------------------------------------------------------

# Error Handling

Retry:

-   HTTP 429
-   HTTP 500
-   HTTP 503

Exponential backoff:

    1s
    2s
    4s
    8s
    16s

After retries:

-   log error
-   continue remaining tables

------------------------------------------------------------------------

# Logging

Log:

-   Start time
-   End time
-   Table
-   Rows inserted
-   Rows updated
-   Rows skipped
-   Duration
-   Errors

------------------------------------------------------------------------

# Security

Never expose:

-   Service account JSON
-   OAuth tokens
-   Spreadsheet ID in frontend

Only backend communicates with Google.

------------------------------------------------------------------------

# Performance

-   Batch API requests
-   Cache sheet metadata
-   Reuse API client
-   Minimize reads

------------------------------------------------------------------------

# Future Enhancements

-   Restore database from Sheets
-   Multiple backup destinations
-   CSV export
-   Google Drive folder backups
-   Email backup reports

------------------------------------------------------------------------

# Acceptance Criteria

-   Creates spreadsheet tabs automatically if needed.
-   Incremental synchronization works correctly.
-   No duplicate rows.
-   Scheduled backups run automatically.
-   Manual backup endpoint works.
-   Logs are generated.
-   Retries on transient failures.
-   Credentials stored securely.
-   Supports datasets with at least 100,000 rows efficiently through
    batching.

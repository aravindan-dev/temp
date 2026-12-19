package com.rit.canteen.sales.service;

import java.math.BigDecimal;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestTemplate;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rit.canteen.sales.model.GoogleSheetsBackupConfig;
import com.rit.canteen.sales.model.GoogleSheetsMonthlySpreadsheet;
import com.rit.canteen.sales.model.Order;
import com.rit.canteen.sales.model.OrderItem;
import com.rit.canteen.sales.model.Product;
import com.rit.canteen.sales.model.Stall;
import com.rit.canteen.sales.model.TokenTransaction;
import com.rit.canteen.sales.model.TokenUnit;
import com.rit.canteen.sales.repository.GoogleSheetsBackupConfigRepository;
import com.rit.canteen.sales.repository.GoogleSheetsMonthlySpreadsheetRepository;
import com.rit.canteen.sales.repository.OrderRepository;
import com.rit.canteen.sales.repository.ProductRepository;
import com.rit.canteen.sales.repository.StallRepository;
import com.rit.canteen.sales.repository.TokenTransactionRepository;
import com.rit.canteen.sales.repository.TokenUnitRepository;
import com.rit.canteen.sales.repository.UserRepository;
import com.rit.canteen.sales.repository.SystemUserRepository;

import io.jsonwebtoken.Jwts;
import jakarta.annotation.PostConstruct;

@Service
@EnableScheduling
public class GoogleSheetsBackupService {

    private static final Logger log = LoggerFactory.getLogger(GoogleSheetsBackupService.class);
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean isSyncing = new AtomicBoolean(false);

    @Autowired
    private GoogleSheetsBackupConfigRepository backupConfigRepository;

    @Autowired
    private GoogleSheetsMonthlySpreadsheetRepository monthlySpreadsheetRepository;

    @Autowired
    private StallRepository stallRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private TokenTransactionRepository tokenTransactionRepository;

    @Autowired
    private TokenUnitRepository tokenUnitRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SystemUserRepository systemUserRepository;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${google.sheets.api-key:AIzaSyBhkQplzCJiOyfdeMjSlw2V7B__XhBYlJY}")
    private String apiKey;

    @PostConstruct
    public void init() {
        if (!backupConfigRepository.existsById(1L)) {
            GoogleSheetsBackupConfig config = new GoogleSheetsBackupConfig();
            config.setId(1L);
            config.setBackupInterval("OFF");
            backupConfigRepository.save(config);
            log.info("Initialized default Google Sheets Backup Config.");
        }
    }

    public GoogleSheetsBackupConfig getConfig() {
        return backupConfigRepository.findById(1L).orElseGet(() -> {
            GoogleSheetsBackupConfig config = new GoogleSheetsBackupConfig();
            config.setId(1L);
            config.setBackupInterval("OFF");
            return backupConfigRepository.save(config);
        });
    }

    public GoogleSheetsBackupConfig updateInterval(String interval) {
        GoogleSheetsBackupConfig config = getConfig();
        config.setBackupInterval(interval.toUpperCase());
        return backupConfigRepository.save(config);
    }

    public boolean isSyncingNow() {
        return isSyncing.get();
    }

    // High frequency scheduler (every 5 minutes) that checks if sync is due based on configuration interval
    @Scheduled(fixedDelay = 300000)
    public void scheduleBackupCheck() {
        GoogleSheetsBackupConfig config = getConfig();
        String interval = config.getBackupInterval();
        if ("OFF".equalsIgnoreCase(interval)) {
            return;
        }

        LocalDateTime lastRun = config.getLastBackupTime();
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Kolkata"));

        boolean shouldRun = false;
        if (lastRun == null) {
            shouldRun = true;
        } else {
            if ("DAILY".equalsIgnoreCase(interval)) {
                shouldRun = lastRun.toLocalDate().isBefore(now.toLocalDate());
            } else if ("WEEKLY".equalsIgnoreCase(interval)) {
                shouldRun = lastRun.plusDays(7).isBefore(now);
            } else if ("MONTHLY".equalsIgnoreCase(interval)) {
                shouldRun = lastRun.getYear() != now.getYear() || lastRun.getMonthValue() != now.getMonthValue();
            }
        }

        if (shouldRun) {
            log.info("Scheduled backup is due. Triggering Google Sheets synchronization...");
            triggerBackupAsync(false);
        }
    }

    public void triggerBackupAsync(boolean forceFull) {
        if (isSyncing.compareAndSet(false, true)) {
            executor.submit(() -> {
                try {
                    performBackup(forceFull);
                } catch (Exception e) {
                    log.error("Error during background Google Sheets backup execution", e);
                } finally {
                    isSyncing.set(false);
                }
            });
        } else {
            log.warn("Backup already in progress. Skipping trigger.");
        }
    }

    private boolean isServiceAccountFile(java.io.File file) {
        try {
            String content = new String(java.nio.file.Files.readAllBytes(file.toPath()));
            return content.contains("\"service_account\"") || content.contains("\"client_email\"");
        } catch (Exception e) {
            return false;
        }
    }

    public boolean hasServiceAccountConfigured() {
        String jsonPath = System.getenv("GOOGLE_SERVICE_ACCOUNT_JSON");
        if (jsonPath != null && !jsonPath.trim().isEmpty() && !jsonPath.contains("\"client_secret\"")) {
            return true;
        }
        for (String path : Arrays.asList("service-account.json", "service_account.json", "backend/service-account.json", "backend/service_account.json", "../service-account.json", "../service_account.json")) {
            java.io.File localFile = new java.io.File(path);
            if (localFile.exists() && isServiceAccountFile(localFile)) {
                return true;
            }
        }
        return false;
    }

    public String getCredentialWarning() {
        if (hasServiceAccountConfigured()) {
            return null;
        }
        // Check if there is an OAuth client_secret.json in workspace root or backend
        java.io.File csFile = new java.io.File("client_secret.json");
        if (!csFile.exists()) {
            csFile = new java.io.File("backend/client_secret.json");
        }
        if (!csFile.exists()) {
            csFile = new java.io.File("../client_secret.json");
        }
        if (csFile.exists()) {
            return "Detected 'client_secret.json' file. This is an OAuth 2.0 client credentials file, NOT a Google Service Account JSON file. Automated background syncs require a Service Account JSON file. Please create a Service Account key in your Google Cloud Console.";
        }

        // Also check if they named the client_secret file as service-account.json or service_account.json
        for (String path : Arrays.asList("service-account.json", "service_account.json", "backend/service-account.json", "backend/service_account.json", "../service-account.json", "../service_account.json")) {
            java.io.File saFile = new java.io.File(path);
            if (saFile.exists() && !isServiceAccountFile(saFile)) {
                return "The '" + saFile.getName() + "' file you provided is an OAuth 2.0 client credentials file, NOT a Google Service Account JSON file. Please create and download a Service Account JSON key from Google Cloud Console.";
            }
        }

        return null;
    }

    private void shareSpreadsheetWithAdmins(String spreadsheetId) {
        try {
            String token = getAccessToken();
            if (token == null) {
                return;
            }

            // Fetch Master admins email addresses from database
            List<String> adminEmails = new ArrayList<>();
            try {
                List<com.rit.canteen.sales.model.SystemUser> masters = systemUserRepository.findByRole("MASTER");
                for (com.rit.canteen.sales.model.SystemUser admin : masters) {
                    if (admin.getEmail() != null && !admin.getEmail().trim().isEmpty()) {
                        adminEmails.add(admin.getEmail().trim());
                    }
                }
            } catch (Exception e) {
                log.error("Failed to query Master admins from database", e);
            }

            // Also check for any custom share email in env variables
            String envShareEmail = System.getenv("GOOGLE_SHARE_EMAIL");
            if (envShareEmail != null && !envShareEmail.trim().isEmpty()) {
                adminEmails.add(envShareEmail.trim());
            }

            if (adminEmails.isEmpty()) {
                return;
            }

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(token);

            String url = "https://www.googleapis.com/drive/v3/files/" + spreadsheetId + "/permissions";

            for (String email : adminEmails) {
                try {
                    Map<String, Object> body = new HashMap<>();
                    body.put("role", "writer");
                    body.put("type", "user");
                    body.put("emailAddress", email);

                    HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
                    restTemplate.postForEntity(url, entity, String.class);
                    log.info("Successfully shared spreadsheet {} with {}", spreadsheetId, email);
                } catch (Exception e) {
                    log.warn("Failed to share spreadsheet {} with {}: {}", spreadsheetId, email, e.getMessage());
                }
            }
        } catch (Exception e) {
            log.warn("Failed to execute spreadsheet sharing sequence: {}", e.getMessage());
        }
    }

    public synchronized void performBackup(boolean forceFull) {
        log.info("Starting Google Sheets Backup...");
        GoogleSheetsBackupConfig config = getConfig();
        ZoneId zone = ZoneId.of("Asia/Kolkata");
        LocalDateTime now = LocalDateTime.now(zone);
        config.setLastBackupTime(now);
        backupConfigRepository.save(config);

        if (!hasServiceAccountConfigured()) {
            String warning = getCredentialWarning();
            if (warning == null) {
                warning = "Backup configuration error:\nGoogle Service Account JSON credentials not found.\nGoogle Sheets API requires a Service Account or OAuth token to perform write operations (API keys are read-only).\n\nPlease place a 'service-account.json' file in the 'backend/' directory, or set the GOOGLE_SERVICE_ACCOUNT_JSON environment variable.";
            }
            log.warn(warning);
            config.setErrorLog(warning);
            config.setFailedRecords(7);
            backupConfigRepository.save(config);
            return;
        }

        StringBuilder errorsBuilder = new StringBuilder();
        int totalSynced = 0;
        int totalFailed = 0;

        try {
            // 1. Determine Date Range based on selected backup interval
            String interval = config.getBackupInterval();
            LocalDateTime startTime;
            LocalDateTime endTime = now;

            if (forceFull) {
                startTime = LocalDateTime.of(2020, 1, 1, 0, 0); // Effectively all records
            } else if ("DAILY".equalsIgnoreCase(interval)) {
                startTime = now.minusDays(1);
            } else if ("WEEKLY".equalsIgnoreCase(interval)) {
                startTime = now.minusDays(7);
            } else if ("MONTHLY".equalsIgnoreCase(interval)) {
                startTime = now.minusDays(30);
            } else {
                // Default fallback: sync current calendar month's records
                startTime = LocalDate.now(zone).withDayOfMonth(1).atStartOfDay();
            }

            log.info("Fetching database records between {} and {}", startTime, endTime);

            // 2. Fetch all required tables
            List<Stall> stalls = stallRepository.findAll();
            List<Product> products = productRepository.findAll();
            List<Order> orders = orderRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(startTime, endTime);
            List<TokenTransaction> transactions = tokenTransactionRepository.findByTimestampBetweenOrderByTimestampDesc(startTime, endTime);
            List<TokenUnit> tokenUnits = tokenUnitRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(startTime, endTime);

            // 3. Group dynamic/historical records by month-year (yyyy-MM)
            Map<String, List<Order>> ordersByMonth = new HashMap<>();
            Map<String, List<TokenTransaction>> txsByMonth = new HashMap<>();
            Map<String, List<TokenUnit>> tusByMonth = new HashMap<>();

            for (Order o : orders) {
                String m = o.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM"));
                ordersByMonth.computeIfAbsent(m, k -> new ArrayList<>()).add(o);
            }
            for (TokenTransaction tx : transactions) {
                String m = tx.getTimestamp().format(DateTimeFormatter.ofPattern("yyyy-MM"));
                txsByMonth.computeIfAbsent(m, k -> new ArrayList<>()).add(tx);
            }
            for (TokenUnit tu : tokenUnits) {
                String m = tu.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM"));
                tusByMonth.computeIfAbsent(m, k -> new ArrayList<>()).add(tu);
            }

            // Gather all distinct months present in the sync batch
            java.util.Set<String> distinctMonths = new java.util.HashSet<>();
            distinctMonths.addAll(ordersByMonth.keySet());
            distinctMonths.addAll(txsByMonth.keySet());
            distinctMonths.addAll(tusByMonth.keySet());

            // If no historical data was fetched, ensure at least current month is processed
            if (distinctMonths.isEmpty()) {
                distinctMonths.add(now.format(DateTimeFormatter.ofPattern("yyyy-MM")));
            }

            log.info("Backup will process spreadsheets for months: {}", distinctMonths);

            // 4. Perform backups for each month independently
            for (String monthYear : distinctMonths) {
                java.time.YearMonth ym = java.time.YearMonth.parse(monthYear, DateTimeFormatter.ofPattern("yyyy-MM"));
                String monthYearDisplay = ym.format(DateTimeFormatter.ofPattern("MMMM yyyy"));

                // Resolve/Create spreadsheet for this month
                String spreadsheetId = resolveSpreadsheetId(monthYear, monthYearDisplay, errorsBuilder);
                if (spreadsheetId == null) {
                    errorsBuilder.append("Could not resolve spreadsheet ID for month ").append(monthYear).append("\n");
                    totalFailed++;
                    continue;
                }

                log.info("Syncing month {} to Spreadsheet ID: {}", monthYearDisplay, spreadsheetId);

                // Sync Stalls (Master Table)
                try {
                    syncTable(spreadsheetId, "Stalls", new String[]{"Stall ID", "Name", "Description", "Session Optional", "Temporarily Closed"}, stalls,
                            s -> String.valueOf(s.getId()),
                            s -> Arrays.asList(s.getId(), s.getName(), s.getDescription(), s.isSessionOptional(), s.isTemporarilyClosed())
                    );
                    totalSynced += stalls.size();
                } catch (Exception e) {
                    log.error("Failed to sync Stalls for month " + monthYear, e);
                    errorsBuilder.append("Stalls Sync Error (").append(monthYearDisplay).append("): ").append(e.getMessage()).append("\n");
                    totalFailed++;
                }

                // Sync Items (Master Table)
                try {
                    syncTable(spreadsheetId, "Items", new String[]{"Product ID", "Item ID", "Name", "Category", "Description", "Price", "Base Price", "Stock", "Veg", "Active"}, products,
                            p -> String.valueOf(p.getId()),
                            p -> Arrays.asList(p.getProductId(), p.getId(), p.getName(), p.getCategory(), p.getDescription(), p.getPrice(), p.getBasePrice(), p.getStock(), p.isVeg(), p.isActive())
                    );
                    totalSynced += products.size();
                } catch (Exception e) {
                    log.error("Failed to sync Items for month " + monthYear, e);
                    errorsBuilder.append("Items Sync Error (").append(monthYearDisplay).append("): ").append(e.getMessage()).append("\n");
                    totalFailed++;
                }

                // Sync Month-Grouped Orders
                List<Order> monthOrders = ordersByMonth.getOrDefault(monthYear, Collections.emptyList());
                try {
                    syncTable(spreadsheetId, "Orders", new String[]{"Order ID", "Order Number", "Display Order ID", "User ID", "Total Amount", "Status", "Payment Method", "Order Type", "Is Archived", "Has Feedback", "Created At"}, monthOrders,
                            o -> String.valueOf(o.getId()),
                            o -> Arrays.asList(o.getId(), o.getOrderNumber(), o.getDisplayOrderId(), o.getUserId(), o.getTotalAmount(), o.getStatus(), o.getPaymentMethod(), o.getOrderType(), o.isArchived(), o.isHasFeedback(), o.getCreatedAt().toString())
                    );
                    totalSynced += monthOrders.size();
                } catch (Exception e) {
                    log.error("Failed to sync Orders for month " + monthYear, e);
                    errorsBuilder.append("Orders Sync Error (").append(monthYearDisplay).append("): ").append(e.getMessage()).append("\n");
                    totalFailed++;
                }

                // Sync Month-Grouped Order Items
                try {
                    List<OrderItem> monthOrderItems = new ArrayList<>();
                    for (Order o : monthOrders) {
                        if (o.getItems() != null) {
                            monthOrderItems.addAll(o.getItems());
                        }
                    }
                    syncTable(spreadsheetId, "Order Items", new String[]{"Item ID", "Order ID", "Product ID", "Product Name", "Price", "Quantity", "Stall ID", "Stall Name"}, monthOrderItems,
                            oi -> String.valueOf(oi.getId()),
                            oi -> Arrays.asList(oi.getId(), oi.getOrder() != null ? oi.getOrder().getId() : null, oi.getProductId(), oi.getProductName(), oi.getPrice(), oi.getQuantity(), oi.getStallId(), oi.getStallName())
                    );
                    totalSynced += monthOrderItems.size();
                } catch (Exception e) {
                    log.error("Failed to sync Order Items for month " + monthYear, e);
                    errorsBuilder.append("Order Items Sync Error (").append(monthYearDisplay).append("): ").append(e.getMessage()).append("\n");
                    totalFailed++;
                }

                // Sync Month-Grouped Transactions
                List<TokenTransaction> monthTransactions = txsByMonth.getOrDefault(monthYear, Collections.emptyList());
                try {
                    syncTable(spreadsheetId, "Transactions", new String[]{"Transaction ID", "User ID", "User Name", "Amount", "Type", "Description", "Reference ID", "Timestamp"}, monthTransactions,
                            t -> String.valueOf(t.getId()),
                            t -> Arrays.asList(t.getId(), t.getUser() != null ? t.getUser().getId() : null, t.getUser() != null ? t.getUser().getName() : null, t.getAmount(), t.getType().name(), t.getDescription(), t.getReferenceId(), t.getTimestamp().toString())
                    );
                    totalSynced += monthTransactions.size();
                } catch (Exception e) {
                    log.error("Failed to sync Transactions for month " + monthYear, e);
                    errorsBuilder.append("Transactions Sync Error (").append(monthYearDisplay).append("): ").append(e.getMessage()).append("\n");
                    totalFailed++;
                }

                // Sync Month-Grouped RITz Token Units
                List<TokenUnit> monthTokenUnits = tusByMonth.getOrDefault(monthYear, Collections.emptyList());
                try {
                    syncTable(spreadsheetId, "RITz Token Units", new String[]{"Token ID", "Token Hash", "Owner ID", "Status", "Order Ref", "Created At", "Spent At"}, monthTokenUnits,
                            tu -> String.valueOf(tu.getId()),
                            tu -> Arrays.asList(tu.getId(), tu.getTokenHash(), tu.getOwnerId(), tu.getStatus().name(), tu.getOrderRef(), tu.getCreatedAt().toString(), tu.getSpentAt() != null ? tu.getSpentAt().toString() : "")
                    );
                    totalSynced += monthTokenUnits.size();
                } catch (Exception e) {
                    log.error("Failed to sync RITz Token Units for month " + monthYear, e);
                    errorsBuilder.append("RITz Token Units Sync Error (").append(monthYearDisplay).append("): ").append(e.getMessage()).append("\n");
                    totalFailed++;
                }

                // Generate and Sync Month-Grouped Revenue Summary
                try {
                    Map<LocalDate, Map<String, BigDecimal>> dailyRevenue = new TreeMap<>();
                    Map<LocalDate, Integer> dailyOrdersCount = new HashMap<>();

                    for (TokenTransaction tx : monthTransactions) {
                        LocalDate date = tx.getTimestamp().toLocalDate();
                        dailyRevenue.putIfAbsent(date, new HashMap<>());
                        Map<String, BigDecimal> valMap = dailyRevenue.get(date);
                        valMap.putIfAbsent("SPEND", BigDecimal.ZERO);
                        valMap.putIfAbsent("TOPUP", BigDecimal.ZERO);
                        valMap.putIfAbsent("REFUND", BigDecimal.ZERO);

                        String type = tx.getType().name();
                        valMap.put(type, valMap.get(type).add(tx.getAmount()));
                    }

                    for (Order o : monthOrders) {
                        LocalDate date = o.getCreatedAt().toLocalDate();
                        dailyOrdersCount.put(date, dailyOrdersCount.getOrDefault(date, 0) + 1);
                    }

                    List<Map.Entry<LocalDate, Map<String, BigDecimal>>> revenueList = new ArrayList<>(dailyRevenue.entrySet());
                    syncTable(spreadsheetId, "Revenue Summary", new String[]{"Date", "Total Spend (Revenue)", "Total Topups", "Total Refunds", "Net Revenue", "Orders Count"}, revenueList,
                            entry -> entry.getKey().toString(),
                            entry -> {
                                LocalDate date = entry.getKey();
                                Map<String, BigDecimal> valMap = entry.getValue();
                                BigDecimal spend = valMap.getOrDefault("SPEND", BigDecimal.ZERO);
                                BigDecimal topup = valMap.getOrDefault("TOPUP", BigDecimal.ZERO);
                                BigDecimal refund = valMap.getOrDefault("REFUND", BigDecimal.ZERO);
                                BigDecimal net = spend.add(topup).subtract(refund);
                                int orderCount = dailyOrdersCount.getOrDefault(date, 0);
                                return Arrays.asList(date.toString(), spend, topup, refund, net, orderCount);
                            }
                    );
                    totalSynced += revenueList.size();
                } catch (Exception e) {
                    log.error("Failed to sync Revenue Summary for month " + monthYear, e);
                    errorsBuilder.append("Revenue Summary Sync Error (").append(monthYearDisplay).append("): ").append(e.getMessage()).append("\n");
                    totalFailed++;
                }

                // Share the spreadsheet with master admins in background
                shareSpreadsheetWithAdmins(spreadsheetId);
            }

            // Final Update config
            config = getConfig();
            if (errorsBuilder.length() == 0) {
                config.setLastSuccessfulSync(LocalDateTime.now(zone));
                config.setErrorLog("Backup completed successfully.");
            } else {
                config.setErrorLog(errorsBuilder.toString());
            }
            config.setRecordsSynced(totalSynced);
            config.setFailedRecords(totalFailed);
            backupConfigRepository.save(config);

            log.info("Google Sheets Backup sync complete. Synced = {}, Failed = {}", totalSynced, totalFailed);

        } catch (Exception e) {
            log.error("Critical error in Google Sheets Backup execution", e);
            config = getConfig();
            errorsBuilder.append("Critical Error: ").append(e.getMessage());
            config.setErrorLog(errorsBuilder.toString());
            config.setFailedRecords(totalFailed + 1);
            backupConfigRepository.save(config);
        }
    }

    private String resolveSpreadsheetId(String monthYear, String monthYearDisplay, StringBuilder errorsBuilder) {
        // 1. Env Var override
        String envSheetId = System.getenv("GOOGLE_SHEET_ID");
        if (envSheetId != null && !envSheetId.trim().isEmpty()) {
            return envSheetId;
        }

        // 2. Database Lookup
        Optional<GoogleSheetsMonthlySpreadsheet> existing = monthlySpreadsheetRepository.findById(monthYear);
        if (existing.isPresent()) {
            return existing.get().getSpreadsheetId();
        }

        // 3. Create Spreadsheet
        try {
            log.info("Creating a new Google Spreadsheet for: {}", monthYearDisplay);
            String title = "Tillo POS Backup - " + monthYearDisplay;
            Map<String, Object> body = new HashMap<>();
            body.put("properties", Map.of("title", title));
            body.put("sheets", Arrays.asList(
                    Map.of("properties", Map.of("title", "Stalls")),
                    Map.of("properties", Map.of("title", "Items")),
                    Map.of("properties", Map.of("title", "Orders")),
                    Map.of("properties", Map.of("title", "Order Items")),
                    Map.of("properties", Map.of("title", "Transactions")),
                    Map.of("properties", Map.of("title", "RITz Token Units")),
                    Map.of("properties", Map.of("title", "Revenue Summary"))
            ));

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            String token = getAccessToken();
            if (token != null) {
                headers.setBearerAuth(token);
            }

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            String url = "https://sheets.googleapis.com/v4/spreadsheets";
            if (token == null) {
                url += "?key=" + apiKey;
            }

            ResponseEntity<String> response = restTemplate.postForEntity(url, entity, String.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                String sheetId = root.path("spreadsheetId").asText();
                if (sheetId != null && !sheetId.isEmpty()) {
                    monthlySpreadsheetRepository.save(new GoogleSheetsMonthlySpreadsheet(monthYear, sheetId));
                    return sheetId;
                }
            }
        } catch (Exception e) {
            log.error("Error creating Google Spreadsheet automatically", e);
            errorsBuilder.append("Failed to create spreadsheet: ").append(e.getMessage()).append(". ");
        }

        // 4. Fallback default spreadsheet id (if creation is blocked due to API limitations)
        String fallbackId = "1vU_O4-R0T5Rz-L2yU_Jp730kQfW5Z2U-7dZf8Z4Q7QY"; // fallback public sheet
        log.warn("Falling back to pre-configured public spreadsheet: {}", fallbackId);
        errorsBuilder.append("Falling back to pre-configured public spreadsheet: ").append(fallbackId).append("\n");
        return fallbackId;
    }

    private <T> void syncTable(
            String spreadsheetId,
            String sheetName,
            String[] headers,
            List<T> entities,
            java.util.function.Function<T, String> idExtractor,
            java.util.function.Function<T, List<Object>> rowMapper
    ) throws Exception {
        ensureSheetExists(spreadsheetId, sheetName);

        // Fetch current sheet contents
        String token = getAccessToken();
        HttpHeaders httpHeaders = new HttpHeaders();
        if (token != null) {
            httpHeaders.setBearerAuth(token);
        }
        HttpEntity<?> entity = new HttpEntity<>(httpHeaders);

        String readUrl = "https://sheets.googleapis.com/v4/spreadsheets/" + spreadsheetId + "/values/" + sheetName + "!A:ZZ";
        if (token == null) {
            readUrl += "?key=" + apiKey;
        }

        List<List<Object>> existingRows = new ArrayList<>();
        try {
            ResponseEntity<String> readResponse = restTemplate.exchange(readUrl, HttpMethod.GET, entity, String.class);
            if (readResponse.getStatusCode().is2xxSuccessful() && readResponse.getBody() != null) {
                JsonNode root = objectMapper.readTree(readResponse.getBody());
                JsonNode valuesNode = root.path("values");
                if (valuesNode.isArray()) {
                    for (JsonNode rowNode : valuesNode) {
                        List<Object> row = new ArrayList<>();
                        for (JsonNode cell : rowNode) {
                            row.add(cell.asText());
                        }
                        existingRows.add(row);
                    }
                }
            }
        } catch (HttpClientErrorException.NotFound | HttpClientErrorException.BadRequest e) {
            // Sheet might be empty or not populated yet
            log.info("Sheet {} read returned 404 or bad request, assuming it requires fresh headers", sheetName);
        }

        List<Map<String, Object>> updateData = new ArrayList<>();
        int colCount = headers.length;
        String endCol = getColumnLetter(colCount - 1);

        if (existingRows.isEmpty()) {
            // Overwrite row 1 with headers
            Map<String, Object> headerRange = new HashMap<>();
            headerRange.put("range", sheetName + "!A1:" + endCol + "1");
            headerRange.put("values", Collections.singletonList(Arrays.asList(headers)));
            updateData.add(headerRange);

            // Populate all records
            List<List<Object>> rowValues = new ArrayList<>();
            for (T item : entities) {
                rowValues.add(rowMapper.apply(item));
            }
            if (!rowValues.isEmpty()) {
                Map<String, Object> dataRange = new HashMap<>();
                dataRange.put("range", sheetName + "!A2:" + endCol + (rowValues.size() + 1));
                dataRange.put("values", rowValues);
                updateData.add(dataRange);
            }
        } else {
            // Build index map of existing IDs
            Map<String, Integer> idToRowMap = new HashMap<>();
            for (int i = 1; i < existingRows.size(); i++) {
                List<Object> row = existingRows.get(i);
                if (!row.isEmpty()) {
                    idToRowMap.put(String.valueOf(row.get(0)), i + 1);
                }
            }

            int lastRowNumber = existingRows.size();
            List<List<Object>> newRows = new ArrayList<>();

            for (T item : entities) {
                String id = idExtractor.apply(item);
                List<Object> mappedValues = rowMapper.apply(item);

                // Ensure all values are represented as clean Strings for comparison/storage
                List<Object> strMappedValues = new ArrayList<>();
                for (Object v : mappedValues) {
                    strMappedValues.add(v == null ? "" : String.valueOf(v));
                }

                if (idToRowMap.containsKey(id)) {
                    int rowNum = idToRowMap.get(id);
                    // Compare values to see if they changed (incremental sync)
                    List<Object> existingRow = existingRows.get(rowNum - 1);
                    boolean isDifferent = false;
                    for (int k = 0; k < Math.min(strMappedValues.size(), existingRow.size()); k++) {
                        if (!String.valueOf(strMappedValues.get(k)).equals(String.valueOf(existingRow.get(k)))) {
                            isDifferent = true;
                            break;
                        }
                    }
                    if (strMappedValues.size() != existingRow.size()) {
                        isDifferent = true;
                    }

                    if (isDifferent) {
                        Map<String, Object> updateRow = new HashMap<>();
                        updateRow.put("range", sheetName + "!A" + rowNum + ":" + endCol + rowNum);
                        updateRow.put("values", Collections.singletonList(strMappedValues));
                        updateData.add(updateRow);
                    }
                } else {
                    newRows.add(strMappedValues);
                }
            }

            // Append new rows
            if (!newRows.isEmpty()) {
                int startNewRow = lastRowNumber + 1;
                int endNewRow = lastRowNumber + newRows.size();
                Map<String, Object> appendBlock = new HashMap<>();
                appendBlock.put("range", sheetName + "!A" + startNewRow + ":" + endCol + endNewRow);
                appendBlock.put("values", newRows);
                updateData.add(appendBlock);
            }
        }

        // Apply batch updates
        if (!updateData.isEmpty()) {
            executeBatchUpdateValues(spreadsheetId, updateData);
        }
    }

    private void ensureSheetExists(String spreadsheetId, String sheetName) {
        String token = getAccessToken();
        HttpHeaders httpHeaders = new HttpHeaders();
        if (token != null) {
            httpHeaders.setBearerAuth(token);
        }
        HttpEntity<?> entity = new HttpEntity<>(httpHeaders);

        String getUrl = "https://sheets.googleapis.com/v4/spreadsheets/" + spreadsheetId;
        if (token == null) {
            getUrl += "?key=" + apiKey;
        }

        try {
            ResponseEntity<String> response = restTemplate.exchange(getUrl, HttpMethod.GET, entity, String.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                JsonNode sheetsNode = root.path("sheets");
                if (sheetsNode.isArray()) {
                    for (JsonNode s : sheetsNode) {
                        String title = s.path("properties").path("title").asText();
                        if (sheetName.equalsIgnoreCase(title)) {
                            return; // Sheet already exists
                        }
                    }
                }
            }

            // Create sheet if missing
            log.info("Sheet {} is missing. Creating via batchUpdate...", sheetName);
            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("requests", Collections.singletonList(
                    Map.of("addSheet", Map.of("properties", Map.of("title", sheetName)))
            ));

            HttpHeaders postHeaders = new HttpHeaders();
            postHeaders.setContentType(MediaType.APPLICATION_JSON);
            if (token != null) {
                postHeaders.setBearerAuth(token);
            }

            HttpEntity<Map<String, Object>> postEntity = new HttpEntity<>(requestBody, postHeaders);
            String postUrl = "https://sheets.googleapis.com/v4/spreadsheets/" + spreadsheetId + ":batchUpdate";
            if (token == null) {
                postUrl += "?key=" + apiKey;
            }

            restTemplate.postForEntity(postUrl, postEntity, String.class);
            log.info("Successfully created missing sheet: {}", sheetName);

        } catch (Exception e) {
            log.warn("Failed to check/create sheet {} in spreadsheet {}: {}", sheetName, spreadsheetId, e.getMessage());
        }
    }

    private void executeBatchUpdateValues(String spreadsheetId, List<Map<String, Object>> data) throws Exception {
        String token = getAccessToken();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            headers.setBearerAuth(token);
        }

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("valueInputOption", "USER_ENTERED");
        requestBody.put("data", data);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);
        String url = "https://sheets.googleapis.com/v4/spreadsheets/" + spreadsheetId + "/values:batchUpdate";
        if (token == null) {
            url += "?key=" + apiKey;
        }

        // Implement retry logic with exponential backoff on HTTP 429/500/503
        int maxRetries = 5;
        int delay = 1000; // start with 1 second
        for (int attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                restTemplate.postForEntity(url, entity, String.class);
                return; // success
            } catch (Exception e) {
                boolean isRetryable = false;
                if (e instanceof HttpServerErrorException) {
                    HttpStatus status = (HttpStatus) ((HttpServerErrorException) e).getStatusCode();
                    if (status == HttpStatus.INTERNAL_SERVER_ERROR || status == HttpStatus.SERVICE_UNAVAILABLE) {
                        isRetryable = true;
                    }
                } else if (e instanceof HttpClientErrorException) {
                    HttpStatus status = (HttpStatus) ((HttpClientErrorException) e).getStatusCode();
                    if (status == HttpStatus.TOO_MANY_REQUESTS) {
                        isRetryable = true;
                    }
                }

                if (isRetryable && attempt < maxRetries) {
                    log.warn("Google Sheets batchUpdate attempt {} failed. Retrying in {} ms...", attempt, delay);
                    Thread.sleep(delay);
                    delay *= 2; // exponential backoff
                } else {
                    throw e; // fail on last attempt or non-retryable error
                }
            }
        }
    }

    private String getAccessToken() {
        String jsonPath = System.getenv("GOOGLE_SERVICE_ACCOUNT_JSON");
        if (jsonPath == null || jsonPath.trim().isEmpty()) {
            for (String path : Arrays.asList("service-account.json", "service_account.json", "backend/service-account.json", "backend/service_account.json", "../service-account.json", "../service_account.json")) {
                java.io.File localFile = new java.io.File(path);
                if (localFile.exists()) {
                    jsonPath = localFile.getAbsolutePath();
                    break;
                }
            }
        }

        if (jsonPath == null) {
            log.warn("GOOGLE_SERVICE_ACCOUNT_JSON env var or service_account.json file not found. Falling back to API Key authentication.");
            return null;
        }

        try {
            String jsonContent;
            if (new java.io.File(jsonPath).exists()) {
                jsonContent = new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(jsonPath)));
            } else {
                jsonContent = jsonPath; // env var might contain the raw json content
            }

            JsonNode root = objectMapper.readTree(jsonContent);
            String clientEmail = root.path("client_email").asText();
            String privateKeyPem = root.path("private_key").asText();
            String tokenUri = root.path("token_uri").asText("https://oauth2.googleapis.com/token");

            if (clientEmail.isEmpty() || privateKeyPem.isEmpty()) {
                log.warn("Service account JSON content is invalid. Missing client_email or private_key.");
                return null;
            }

            // Extract PrivateKey from PEM
            privateKeyPem = privateKeyPem
                    .replace("-----BEGIN PRIVATE KEY-----", "")
                    .replace("-----END PRIVATE KEY-----", "")
                    .replaceAll("\\s+", "");
            byte[] keyBytes = Base64.getDecoder().decode(privateKeyPem);
            PKCS8EncodedKeySpec spec = new PKCS8EncodedKeySpec(keyBytes);
            KeyFactory kf = KeyFactory.getInstance("RSA");
            PrivateKey privateKey = kf.generatePrivate(spec);

            // Construct JWT token
            long nowMillis = System.currentTimeMillis();
            Date now = new Date(nowMillis);
            Date expiry = new Date(nowMillis + 3600 * 1000); // 1 hour

            String jwtAssertion = Jwts.builder()
                    .header()
                        .type("JWT")
                        .and()
                    .claim("iss", clientEmail)
                    .claim("scope", "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive")
                    .claim("aud", tokenUri)
                    .claim("exp", expiry.getTime() / 1000)
                    .claim("iat", now.getTime() / 1000)
                    .signWith(privateKey, Jwts.SIG.RS256)
                    .compact();

            // Request access token
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            String body = "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=" + jwtAssertion;

            HttpEntity<String> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> tokenResponse = restTemplate.postForEntity(tokenUri, entity, Map.class);
            if (tokenResponse.getStatusCode().is2xxSuccessful() && tokenResponse.getBody() != null) {
                return (String) tokenResponse.getBody().get("access_token");
            }
        } catch (Exception e) {
            log.error("Failed to generate Google OAuth access token", e);
        }

        return null;
    }

    private String getColumnLetter(int colIndex) {
        StringBuilder sb = new StringBuilder();
        while (colIndex >= 0) {
            sb.insert(0, (char) ('A' + (colIndex % 26)));
            colIndex = (colIndex / 26) - 1;
        }
        return sb.toString();
    }
}

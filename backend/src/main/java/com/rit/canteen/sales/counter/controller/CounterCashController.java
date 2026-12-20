package com.rit.canteen.sales.counter.controller;

import com.rit.canteen.sales.counter.model.CounterCashRegister;
import com.rit.canteen.sales.counter.repository.CounterCashRegisterRepository;
import com.rit.canteen.sales.model.Order;
import com.rit.canteen.sales.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/counter/cash-register")
public class CounterCashController {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    @Autowired
    private CounterCashRegisterRepository registerRepository;

    @Autowired
    private OrderRepository orderRepository;

    @GetMapping("/today")
    public ResponseEntity<Map<String, Object>> getTodaySummary() {
        LocalDate today = LocalDate.now(ZONE);
        CounterCashRegister reg = registerRepository.findByRegisterDate(today).orElseGet(() -> {
            CounterCashRegister empty = new CounterCashRegister();
            empty.setRegisterDate(today);
            empty.setOpeningCash(BigDecimal.ZERO);
            empty.setCashOut(BigDecimal.ZERO);
            return empty;
        });

        LocalDateTime start = today.atStartOfDay();
        LocalDateTime end = today.atTime(23, 59, 59);
        List<Order> todayOrders = orderRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(start, end);

        BigDecimal cashSales = BigDecimal.ZERO;
        BigDecimal creditSales = BigDecimal.ZERO;
        BigDecimal onlineSales = BigDecimal.ZERO;

        for (Order o : todayOrders) {
            if ("CANCELLED".equalsIgnoreCase(o.getStatus())) continue;
            String pm = o.getPaymentMethod() != null ? o.getPaymentMethod().toUpperCase() : "";
            BigDecimal amt = o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO;
            if ("CASH".equals(pm) || "COD".equals(pm)) {
                cashSales = cashSales.add(amt);
            } else if ("CREDIT".equals(pm)) {
                creditSales = creditSales.add(amt);
            } else {
                onlineSales = onlineSales.add(amt);
            }
        }

        BigDecimal opening = reg.getOpeningCash() != null ? reg.getOpeningCash() : BigDecimal.ZERO;
        BigDecimal cashOut = reg.getCashOut() != null ? reg.getCashOut() : BigDecimal.ZERO;
        BigDecimal expectedDrawerCash = opening.add(cashSales).subtract(cashOut);

        Map<String, Object> body = new HashMap<>();
        body.put("registerDate", today.toString());
        body.put("openingCash", opening);
        body.put("cashSales", cashSales);
        body.put("creditSales", creditSales);
        body.put("onlineSales", onlineSales);
        body.put("cashOut", cashOut);
        body.put("expectedDrawerCash", expectedDrawerCash);
        body.put("openedBy", reg.getOpenedBy());
        body.put("notes", reg.getNotes());
        body.put("openedAt", reg.getOpenedAt());
        return ResponseEntity.ok(body);
    }

    @PostMapping("/opening")
    public ResponseEntity<Map<String, Object>> setOpeningCash(@RequestBody Map<String, Object> payload) {
        LocalDate today = LocalDate.now(ZONE);
        BigDecimal amount = new BigDecimal(String.valueOf(payload.getOrDefault("openingCash", 0)));
        if (amount.compareTo(BigDecimal.ZERO) < 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Opening cash cannot be negative"));
        }

        CounterCashRegister reg = registerRepository.findByRegisterDate(today).orElseGet(() -> {
            CounterCashRegister created = new CounterCashRegister();
            created.setRegisterDate(today);
            created.setOpenedAt(LocalDateTime.now(ZONE));
            return created;
        });

        reg.setOpeningCash(amount);
        if (payload.get("openedBy") != null) {
            reg.setOpenedBy(String.valueOf(payload.get("openedBy")));
        }
        if (payload.get("notes") != null) {
            reg.setNotes(String.valueOf(payload.get("notes")));
        }
        reg.setUpdatedAt(LocalDateTime.now(ZONE));
        registerRepository.save(reg);

        return getTodaySummary();
    }

    @PostMapping("/cash-out")
    public ResponseEntity<Map<String, Object>> recordCashOut(@RequestBody Map<String, Object> payload) {
        LocalDate today = LocalDate.now(ZONE);
        BigDecimal amount = new BigDecimal(String.valueOf(payload.getOrDefault("amount", 0)));
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Cash out amount must be positive"));
        }

        CounterCashRegister reg = registerRepository.findByRegisterDate(today).orElseGet(() -> {
            CounterCashRegister created = new CounterCashRegister();
            created.setRegisterDate(today);
            created.setOpeningCash(BigDecimal.ZERO);
            created.setCashOut(BigDecimal.ZERO);
            created.setOpenedAt(LocalDateTime.now(ZONE));
            return created;
        });

        BigDecimal currentOut = reg.getCashOut() != null ? reg.getCashOut() : BigDecimal.ZERO;
        reg.setCashOut(currentOut.add(amount));
        if (payload.get("note") != null) {
            String noteText = String.valueOf(payload.get("note")).trim();
            String existing = reg.getNotes() != null && !reg.getNotes().isBlank() ? reg.getNotes() + " | " : "";
            reg.setNotes(existing + "Cash-out ₹" + amount + (noteText.isEmpty() ? "" : " (" + noteText + ")"));
        }
        reg.setUpdatedAt(LocalDateTime.now(ZONE));
        registerRepository.save(reg);

        return getTodaySummary();
    }
}

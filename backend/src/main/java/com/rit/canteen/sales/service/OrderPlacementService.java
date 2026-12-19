package com.rit.canteen.sales.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rit.canteen.sales.model.Order;
import com.rit.canteen.sales.model.OrderItem;
import com.rit.canteen.sales.model.Product;
import com.rit.canteen.sales.repository.OrderRepository;
import com.rit.canteen.sales.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Shared order placement used by direct Ritz-token checkout and post-payment Razorpay fulfillment.
 */
@Service
public class OrderPlacementService {

    public static class PlacementResult {
        public final boolean success;
        public final String orderNumber;
        public final String displayOrderId;
        public final String message;
        public final String errorType;
        public final List<Map<String, Object>> conflicts;
        public final BigDecimal serverTotal;

        private PlacementResult(boolean success, String orderNumber, String displayOrderId,
                                String message, String errorType, List<Map<String, Object>> conflicts,
                                BigDecimal serverTotal) {
            this.success = success;
            this.orderNumber = orderNumber;
            this.displayOrderId = displayOrderId;
            this.message = message;
            this.errorType = errorType;
            this.conflicts = conflicts;
            this.serverTotal = serverTotal;
        }

        public static PlacementResult ok(String orderNumber, String displayOrderId) {
            return new PlacementResult(true, orderNumber, displayOrderId, "Order placed successfully", null, null, null);
        }

        public static PlacementResult fail(String message, String errorType, List<Map<String, Object>> conflicts) {
            return new PlacementResult(false, null, null, message, errorType, conflicts, null);
        }

        public static PlacementResult priceMismatch(BigDecimal serverTotal, BigDecimal clientTotal) {
            return new PlacementResult(false, null, null,
                "Price mismatch detected. Please refresh and try again.",
                "PRICE_ERROR", null, serverTotal);
        }
    }

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private TokenService tokenService;

    @Autowired
    private com.rit.canteen.sales.repository.UserRepository userRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    public static final int MAX_QUANTITY_PER_PRODUCT = 7;

    /**
     * Validates items and returns the server-side total. Does not mutate stock.
     */
    public BigDecimal calculateServerTotal(List<OrderItem> items) {
        return calculateServerTotal(items, true);
    }

    /**
     * Validates items and returns the server-side total with optional per-product limit check.
     */
    public BigDecimal calculateServerTotal(List<OrderItem> items, boolean enforceLimit) {
        if (items == null || items.isEmpty()) {
            throw new IllegalArgumentException("Order must have items");
        }

        if (enforceLimit) {
            Map<Long, Integer> productQuantities = new HashMap<>();
            for (OrderItem item : items) {
                if (item.getProductId() == null) {
                    throw new IllegalArgumentException("Each item must have a productId");
                }
                int qty = item.getQuantity();
                if (qty <= 0) {
                    throw new IllegalArgumentException("Item quantity must be greater than 0");
                }
                productQuantities.merge(item.getProductId(), qty, Integer::sum);
            }

            for (Map.Entry<Long, Integer> entry : productQuantities.entrySet()) {
                if (entry.getValue() > MAX_QUANTITY_PER_PRODUCT) {
                    Product product = productRepository.findById(entry.getKey()).orElse(null);
                    String name = product != null ? product.getName() : "Product #" + entry.getKey();
                    throw new IllegalArgumentException("Maximum quantity of " + MAX_QUANTITY_PER_PRODUCT + " per product exceeded for " + name);
                }
            }
        }

        BigDecimal serverTotal = BigDecimal.ZERO;
        for (OrderItem item : items) {
            if (item.getProductId() == null) {
                throw new IllegalArgumentException("Each item must have a productId");
            }
            Product product = productRepository.findById(item.getProductId())
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + item.getProductId()));

            BigDecimal unitPrice = (product.getOfferPrice() != null && product.getOfferPrice().compareTo(BigDecimal.ZERO) > 0)
                ? product.getOfferPrice() : product.getPrice();

            if (item.getProductName() != null && item.getProductName().endsWith(" (Parcel)") && product.isParcellable()) {
                unitPrice = unitPrice.add(BigDecimal.valueOf(5));
            }
            item.setPrice(unitPrice);
            serverTotal = serverTotal.add(unitPrice.multiply(BigDecimal.valueOf(item.getQuantity())));
        }
        return serverTotal;
    }

    /**
     * Soft stock availability check (no decrement).
     */
    public List<Map<String, Object>> checkStock(List<OrderItem> items) {
        List<Map<String, Object>> conflicts = new ArrayList<>();
        for (OrderItem item : items) {
            if (item.getProductId() == null) continue;
            Product p = productRepository.findById(item.getProductId()).orElse(null);
            int left = (p != null && p.getStock() != null) ? p.getStock() : 0;
            if (left < item.getQuantity()) {
                Map<String, Object> conflict = new HashMap<>();
                conflict.put("productId", item.getProductId());
                conflict.put("productName", item.getProductName());
                conflict.put("requested", item.getQuantity());
                conflict.put("available", left);
                conflicts.add(conflict);
            }
        }
        return conflicts;
    }

    /**
     * Places an order after payment authorization (Ritz tokens or verified Razorpay).
     *
     * Uses REQUIRES_NEW so a stock failure can roll back only the order attempt,
     * allowing the payment flow to credit the wallet as a fallback without
     * UnexpectedRollbackException on the outer transaction.
     *
     * @param deductRitzTokens if true, spends wallet tokens; if false, assumes external payment already captured
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public PlacementResult placeOrder(Order order, boolean deductRitzTokens) {
        if (order.getItems() == null || order.getItems().isEmpty()) {
            return PlacementResult.fail("Order must have items", "VALIDATION_ERROR", null);
        }

        boolean isPosOrder = "POS".equalsIgnoreCase(order.getOrderType());
        BigDecimal serverTotal;
        try {
            serverTotal = calculateServerTotal(order.getItems(), !isPosOrder);
        } catch (IllegalArgumentException e) {
            return PlacementResult.fail(e.getMessage(), "VALIDATION_ERROR", null);
        }

        if (order.getTotalAmount() != null
            && serverTotal.subtract(order.getTotalAmount()).abs().compareTo(new BigDecimal("5")) > 0) {
            return PlacementResult.priceMismatch(serverTotal, order.getTotalAmount());
        }
        order.setTotalAmount(serverTotal);

        // Stock decrement
        List<Map<String, Object>> stockConflicts = new ArrayList<>();
        for (OrderItem item : order.getItems()) {
            Long productId = item.getProductId();
            if (productId != null) {
                int updatedRows = productRepository.decrementStock(productId, item.getQuantity());
                if (updatedRows == 0) {
                    Product p = productRepository.findById(productId).orElse(null);
                    int left = (p != null && p.getStock() != null) ? p.getStock() : 0;
                    Map<String, Object> conflict = new HashMap<>();
                    conflict.put("productId", productId);
                    conflict.put("productName", item.getProductName());
                    conflict.put("requested", item.getQuantity());
                    conflict.put("available", left);
                    stockConflicts.add(conflict);
                }
            }
        }
        if (!stockConflicts.isEmpty()) {
            // Rollback transaction via exception so stock decrements reverse
            throw new StockConflictException(stockConflicts);
        }

        for (OrderItem item : order.getItems()) {
            item.setOrder(order);
            if (item.getStallName() == null || item.getStallName().isEmpty() || "Unknown Stall".equals(item.getStallName())) {
                item.setStallName("RIT Canteen");
            }
        }

        LocalDateTime now = LocalDateTime.now();
        order.setCreatedAt(now);
        LocalDateTime startOfDay = now.toLocalDate().atStartOfDay();
        long todaysOrderCount = orderRepository.countByCreatedAtGreaterThanEqual(startOfDay);
        order.setDisplayOrderId(String.format("%03d", todaysOrderCount + 1));

        // Ensure guest orders are explicitly tagged as GUEST_ORDER
        if (order.getUserId() != null) {
            userRepository.findById(order.getUserId()).ifPresent(u -> {
                if (u.getMembership() != null && u.getMembership().toLowerCase().contains("guest")) {
                    order.setOrderType("GUEST_ORDER");
                }
            });
        }

        if (deductRitzTokens && "RITZ_TOKEN".equals(order.getPaymentMethod())) {
            try {
                tokenService.spend(order.getUserId(), order.getTotalAmount(), "ORD-" + order.getDisplayOrderId());
            } catch (RuntimeException e) {
                if ("INSUFFICIENT_TOKENS".equals(e.getMessage())) {
                    throw new InsufficientTokensException();
                }
                throw e;
            }
        }

        Order saved = orderRepository.save(order);
        return PlacementResult.ok(saved.getOrderNumber(), saved.getDisplayOrderId());
    }

    public Order buildOrderFromPayload(String json, Long userId, String paymentMethod) {
        try {
            Map<String, Object> map = objectMapper.readValue(json, new TypeReference<>() {});
            Order order = new Order();
            order.setUserId(userId);
            order.setPaymentMethod(paymentMethod);
            order.setOrderType(map.get("orderType") != null ? map.get("orderType").toString() : "MY_ORDER");
            if (map.get("totalAmount") != null) {
                order.setTotalAmount(new BigDecimal(map.get("totalAmount").toString()));
            }

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> itemsRaw = (List<Map<String, Object>>) map.get("items");
            List<OrderItem> items = new ArrayList<>();
            if (itemsRaw != null) {
                for (Map<String, Object> ir : itemsRaw) {
                    OrderItem item = new OrderItem();
                    if (ir.get("productId") != null) {
                        item.setProductId(Long.valueOf(ir.get("productId").toString()));
                    }
                    item.setProductName(ir.get("productName") != null ? ir.get("productName").toString() : null);
                    if (ir.get("price") != null) {
                        item.setPrice(new BigDecimal(ir.get("price").toString()));
                    }
                    item.setQuantity(ir.get("quantity") != null ? Integer.parseInt(ir.get("quantity").toString()) : 1);
                    if (ir.get("stallId") != null && !"null".equals(String.valueOf(ir.get("stallId")))) {
                        item.setStallId(Long.valueOf(ir.get("stallId").toString()));
                    }
                    item.setStallName(ir.get("stallName") != null ? ir.get("stallName").toString() : null);
                    items.add(item);
                }
            }
            order.setItems(items);
            return order;
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid order payload: " + e.getMessage());
        }
    }

    public String serializeOrderPayload(Map<String, Object> payload) {
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (Exception e) {
            throw new IllegalArgumentException("Could not serialize order payload");
        }
    }

    public static class StockConflictException extends RuntimeException {
        public final List<Map<String, Object>> conflicts;
        public StockConflictException(List<Map<String, Object>> conflicts) {
            super("CONCURRENCY_STOCK_FAILURE");
            this.conflicts = conflicts;
        }
    }

    public static class InsufficientTokensException extends RuntimeException {
        public InsufficientTokensException() {
            super("INSUFFICIENT_TOKENS");
        }
    }
}

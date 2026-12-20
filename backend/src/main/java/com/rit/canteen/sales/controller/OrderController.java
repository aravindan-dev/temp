package com.rit.canteen.sales.controller;

import com.rit.canteen.sales.model.Order;
import com.rit.canteen.sales.model.OrderItem;
import com.rit.canteen.sales.model.Product;
import com.rit.canteen.sales.model.User;
import com.rit.canteen.sales.repository.OrderRepository;
import com.rit.canteen.sales.repository.ProductRepository;
import io.jsonwebtoken.Claims;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import com.rit.canteen.sales.repository.UserRepository;
import com.rit.canteen.sales.service.OrderArchiverService;
import com.rit.canteen.sales.service.TokenService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderRepository orderRepository;

    @Value("${tillo.wallet.enabled:false}")
    private boolean walletEnabled;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private OrderArchiverService orderArchiverService;

    @Autowired
    private TokenService tokenService;

    @Autowired
    private com.rit.canteen.sales.service.OrderPlacementService orderPlacementService;

    private static final ThreadLocal<List<Map<String, Object>>> requestConflicts = new ThreadLocal<>();

    // ── STAFF/MASTER: all orders ──────────────────────────────────────────

    @GetMapping("/all")
    public ResponseEntity<?> getAllOrders(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String paymentType,
            @RequestParam(required = false) String orderType,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean archived,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
            Specification<Order> spec = (root, query, cb) -> {
                List<Predicate> predicates = new ArrayList<>();
                if (archived != null) {
                    predicates.add(cb.equal(root.get("isArchived"), archived));
                }
                if (startDate != null) predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), startDate));
                if (endDate != null) predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), endDate));
                if (status != null && !status.isEmpty()) predicates.add(cb.equal(root.get("status"), status));
                if (paymentType != null && !paymentType.isEmpty()) predicates.add(cb.equal(root.get("paymentMethod"), paymentType));
                if (orderType != null && !orderType.isEmpty()) predicates.add(cb.equal(root.get("orderType"), orderType));
                if (search != null && !search.isEmpty()) {
                    String searchLower = "%" + search.toLowerCase() + "%";
                    Join<Order, User> userJoin = root.join("user", JoinType.LEFT);
                    predicates.add(cb.or(
                        cb.like(cb.lower(root.get("displayOrderId")), searchLower),
                        cb.like(cb.lower(root.get("orderNumber")), searchLower),
                        cb.like(cb.lower(userJoin.get("name")), searchLower),
                        cb.like(cb.lower(userJoin.get("mobileNumber")), searchLower)
                    ));
                }
                if (query != null && !Long.class.equals(query.getResultType()) && !long.class.equals(query.getResultType())) {
                    root.fetch("user", JoinType.LEFT);
                }
                return cb.and(predicates.toArray(new Predicate[0]));
            };
            Page<Order> orderPage = orderRepository.findAll(spec, pageable);
            return ResponseEntity.ok(orderPage);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/archive-now")
    public ResponseEntity<?> triggerArchival() {
        try {
            int count = orderArchiverService.archiveNow();
            return ResponseEntity.ok(Map.of("success", true, "archivedCount", count));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ── CUSTOMER: place order ─────────────────────────────────────────────

    @PostMapping
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> placeOrder(@RequestBody Order order) {
        // ── SECURITY: Verify userId matches the JWT, or is placed by staff ──
        Long tokenUserId = getTokenUserId();
        if (tokenUserId != null && !tokenUserId.equals(order.getUserId())) {
            // Customer can only order for themselves
            if (!isStaff()) {
                return ResponseEntity.status(403).body(
                    Map.of("success", false, "message", "You can only place orders for yourself"));
            }
        }

        if (isStaff()) {
            boolean hasCustomer = order.getUserId() != null && userRepository.existsById(order.getUserId());
            if (!hasCustomer) {
                Optional<User> posUserOpt = userRepository.findByMobileNumber("0000000000");
                User posUser;
                if (posUserOpt.isPresent()) {
                    posUser = posUserOpt.get();
                } else {
                    posUser = new User();
                    posUser.setMobileNumber("0000000000");
                    posUser.setName("Counter Walk-in");
                    posUser.setPinHash("NOT_APPLICABLE");
                    posUser.setCreatedAt(LocalDateTime.now());
                    posUser.setUpdatedAt(LocalDateTime.now());
                    posUser = userRepository.save(posUser);
                }
                order.setUserId(posUser.getId());
            }
            if (order.getOrderType() == null || order.getOrderType().isBlank()) {
                order.setOrderType("COUNTER_ORDER");
            }
        }

        if (!isStaff() && !walletEnabled) {
            return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "message", "Wallet payments are temporarily disabled. Please complete payment via Razorpay UPI."
            ));
        }

        // Customers cannot mark an order as paid via RAZORPAY without going through PaymentController
        if (!isStaff() && order.getPaymentMethod() != null
                && !"RITZ_TOKEN".equalsIgnoreCase(order.getPaymentMethod())) {
            return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "message", "Online payments must be completed via Razorpay checkout first."
            ));
        }

        if (order.getPaymentMethod() == null || order.getPaymentMethod().isBlank()) {
            order.setPaymentMethod(isStaff() ? "CASH" : "RITZ_TOKEN");
        }

        try {
            var result = orderPlacementService.placeOrder(order, true);
            if (!result.success) {
                Map<String, Object> body = new HashMap<>();
                body.put("success", false);
                body.put("message", result.message);
                if (result.errorType != null) body.put("errorType", result.errorType);
                if (result.conflicts != null) body.put("conflicts", result.conflicts);
                if (result.serverTotal != null) body.put("serverTotal", result.serverTotal);
                return ResponseEntity.badRequest().body(body);
            }
            return ResponseEntity.ok(Map.of(
                "success", true,
                "orderNumber", result.orderNumber,
                "displayOrderId", result.displayOrderId,
                "message", "Order placed successfully"
            ));
        } catch (com.rit.canteen.sales.service.OrderPlacementService.StockConflictException e) {
            requestConflicts.set(e.conflicts);
            throw new RuntimeException("CONCURRENCY_STOCK_FAILURE");
        } catch (com.rit.canteen.sales.service.OrderPlacementService.InsufficientTokensException e) {
            throw new RuntimeException("INSUFFICIENT_TOKENS");
        }
    }

    // ── CUSTOMER: own orders ──────────────────────────────────────────────

    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getUserOrders(@PathVariable Long userId) {
        // Customer can only access their own orders
        Long tokenUserId = getTokenUserId();
        if (tokenUserId != null && !tokenUserId.equals(userId) && !isStaff()) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        return ResponseEntity.ok(orderRepository.findByUserIdOrderByCreatedAtDesc(userId));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<?> cancelOrder(@PathVariable Long id) {
        try {
            return orderRepository.findById(id).map(order -> {
                // ── SECURITY: Verify ownership of order ──
                Long tokenUserId = getTokenUserId();
                if (tokenUserId != null && !tokenUserId.equals(order.getUserId()) && !isStaff()) {
                    return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
                }
                
                String oldStatus = order.getStatus();
                if ("COMPLETED".equalsIgnoreCase(oldStatus) || "DELIVERED".equalsIgnoreCase(oldStatus) || "CANCELLED".equalsIgnoreCase(oldStatus)) {
                    return ResponseEntity.status(400).body(Map.of("error", "Cannot cancel an order that is already " + oldStatus));
                }

                if ("CANCEL_PENDING".equalsIgnoreCase(oldStatus)) {
                    return ResponseEntity.status(400).body(Map.of("error", "Cancellation is already pending for this order."));
                }

                if (!isStaff()) {
                    // Customer cancellation -> CANCEL_PENDING (delayed)
                    order.setStatus("CANCEL_PENDING");
                    order.setCancelRequestedAt(LocalDateTime.now());
                    orderRepository.save(order);
                    return ResponseEntity.ok(Map.of("success", true, "message", "Cancellation requested. It will be processed in 5 minutes unless the order is already being prepared."));
                } else {
                    // Staff manual cancellation -> instant CANCELLED
                    if ("RITZ_TOKEN".equals(order.getPaymentMethod())) {
                        tokenService.refund(order.getUserId(), "ORD-" + order.getDisplayOrderId(),
                                            order.getTotalAmount(), "Order Cancelled by Staff");
                    }
                    order.setStatus("CANCELLED");
                    orderRepository.save(order);
                    return ResponseEntity.ok(Map.of("success", true, "message", "Order cancelled successfully"));
                }
            }).orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ── STAFF/MASTER: order management ────────────────────────────────────

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateOrderStatus(@PathVariable Long id,
                                               @RequestBody Map<String, String> statusUpdate) {
        try {
            String newStatus = statusUpdate.get("status");
            if (newStatus == null || newStatus.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Status is required"));
            }
            return orderRepository.findById(id).map(order -> {
                String oldStatus = order.getStatus();
                String nextStatus = newStatus.toUpperCase();
                if ("CANCELLED".equals(nextStatus) && !"CANCELLED".equals(oldStatus)) {
                    if ("RITZ_TOKEN".equals(order.getPaymentMethod())) {
                        tokenService.refund(order.getUserId(), "ORD-" + order.getDisplayOrderId(),
                                            order.getTotalAmount(), "Status changed to CANCELLED");
                    }
                }
                order.setStatus(nextStatus);
                if (statusUpdate.get("paymentMethod") != null && !statusUpdate.get("paymentMethod").isBlank()) {
                    order.setPaymentMethod(statusUpdate.get("paymentMethod").toUpperCase());
                }
                orderRepository.save(order);
                return ResponseEntity.ok(Map.of("success", true, "message", "Order status updated to " + nextStatus));
            }).orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/reprint")
    public ResponseEntity<?> recordReprint(@PathVariable Long id) {
        return orderRepository.findById(id).map(order -> {
            order.setReprintCount(order.getReprintCount() + 1);
            order.setLastReprintedAt(java.time.LocalDateTime.now());
            orderRepository.save(order);
            return ResponseEntity.ok(Map.of(
                "success", true,
                "reprintCount", order.getReprintCount(),
                "lastReprintedAt", order.getLastReprintedAt().toString()
            ));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateOrder(@PathVariable Long id, @RequestBody Order updatedOrder) {
        try {
            return orderRepository.findById(id).map(existingOrder -> {
                // ── SECURITY: Verify ownership of order ──
                Long tokenUserId = getTokenUserId();
                if (tokenUserId != null && !tokenUserId.equals(existingOrder.getUserId()) && !isStaff()) {
                    return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
                }
                
                // Cannot modify completed/delivered orders
                if ("COMPLETED".equalsIgnoreCase(existingOrder.getStatus()) || "DELIVERED".equalsIgnoreCase(existingOrder.getStatus())) {
                    return ResponseEntity.status(400).body(Map.of("error", "Cannot modify a completed or delivered order"));
                }

                BigDecimal oldAmount = existingOrder.getTotalAmount();
                BigDecimal newAmount = updatedOrder.getTotalAmount();

                if ("RITZ_TOKEN".equals(existingOrder.getPaymentMethod())) {
                    int comparison = newAmount.compareTo(oldAmount);
                    if (comparison > 0) {
                        tokenService.spend(existingOrder.getUserId(), newAmount.subtract(oldAmount),
                                           "ORD-EDIT-" + existingOrder.getDisplayOrderId());
                    } else if (comparison < 0) {
                        tokenService.refund(existingOrder.getUserId(), "ORD-" + existingOrder.getDisplayOrderId(),
                                            oldAmount, "Order price reduced during edit");
                        tokenService.spend(existingOrder.getUserId(), newAmount, "ORD-" + existingOrder.getDisplayOrderId());
                    }
                }

                existingOrder.setTotalAmount(newAmount);
                existingOrder.setPaymentMethod(updatedOrder.getPaymentMethod());
                if (updatedOrder.getStatus() != null) {
                    existingOrder.setStatus(updatedOrder.getStatus().toUpperCase());
                }

                // Safely copy items into new instances (without IDs) to trigger correct orphan removal
                List<OrderItem> newItems = new ArrayList<>();
                if (updatedOrder.getItems() != null) {
                    for (OrderItem item : updatedOrder.getItems()) {
                        OrderItem newItem = new OrderItem();
                        newItem.setProductId(item.getProductId());
                        newItem.setProductName(item.getProductName());
                        newItem.setPrice(item.getPrice());
                        newItem.setQuantity(item.getQuantity());
                        newItem.setStallId(item.getStallId());
                        newItem.setStallName(item.getStallName());
                        newItem.setOrder(existingOrder);
                        newItems.add(newItem);
                    }
                }
                existingOrder.getItems().clear();
                existingOrder.getItems().addAll(newItems);

                Order saved = orderRepository.save(existingOrder);
                return ResponseEntity.ok(saved);
            }).orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<?> handleRuntimeException(RuntimeException e) {
        if ("CONCURRENCY_STOCK_FAILURE".equals(e.getMessage())) {
            List<Map<String, Object>> conflicts = requestConflicts.get();
            requestConflicts.remove();
            return ResponseEntity.status(400).body(Map.of(
                "success", false, "errorType", "STOCK_ERROR",
                "message", "Some items in your cart are no longer available in the requested quantity.",
                "conflicts", conflicts != null ? conflicts : new ArrayList<>()
            ));
        }
        if ("INSUFFICIENT_TOKENS".equals(e.getMessage())) {
            return ResponseEntity.status(400).body(Map.of(
                "success", false, "errorType", "TOKEN_ERROR",
                "message", "Insufficient Ritz Tokens. Please top up your wallet."
            ));
        }
        return ResponseEntity.status(500).body(Map.of(
            "success", false,
            "message", e.getMessage() != null ? e.getMessage() : "Internal Server Error"
        ));
    }

    // ── Helpers ───────────────────────────────────────────────────────────

    private Long getTokenUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getDetails() instanceof Claims claims) {
            Object uid = claims.get("userId");
            if (uid != null) {
                return uid instanceof Integer ? ((Integer) uid).longValue() : (Long) uid;
            }
        }
        return null;
    }

    private boolean isStaff() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return false;
        return auth.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_MASTER")
                       || a.getAuthority().equals("ROLE_MANAGER")
                       || a.getAuthority().equals("ROLE_STAFF"));
    }
}

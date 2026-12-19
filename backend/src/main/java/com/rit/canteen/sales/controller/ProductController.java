package com.rit.canteen.sales.controller;

import com.rit.canteen.sales.model.Product;
import com.rit.canteen.sales.repository.ProductRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.rit.canteen.sales.service.SystemNotificationService;
import com.rit.canteen.sales.util.ProductIdGenerator;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private com.rit.canteen.sales.repository.StallRepository stallRepository;

    @Autowired
    private StockUpdateController stockUpdateController;

    @Autowired
    private SystemNotificationService notificationService;

    @Autowired
    private com.rit.canteen.sales.service.FoodImageService foodImageService;

    @GetMapping
    public org.springframework.data.domain.Page<Product> getAllProducts(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        if (search != null && !search.isEmpty()) {
            return productRepository.findByNameOrCategoryContainingIgnoreCase(search, org.springframework.data.domain.PageRequest.of(page, size));
        }
        return productRepository.findAllWithStalls(org.springframework.data.domain.PageRequest.of(page, size));
    }

    @GetMapping("/drafts")
    public List<Product> getDraftProducts() {
        return productRepository.findByIsDraftTrue();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Long id) {
        return productRepository.findByIdWithStalls(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/category/{categoryName}")
    public List<Product> getProductsByCategory(@PathVariable String categoryName) {
        return productRepository.findByCategory(categoryName);
    }
    
    @GetMapping("/categories")
    public List<String> getAllCategories() {
        return productRepository.findDistinctCategories();
    }

    @GetMapping("/next-id")
    public ResponseEntity<Map<String, Object>> getNextProductId(@RequestParam(required = false) String category) {
        List<String> activeIds = productRepository.findAllActiveProductIds();
        String prefix = ProductIdGenerator.getCategoryPrefix(category);
        String nextId = ProductIdGenerator.generateNextProductId(category, activeIds);
        return ResponseEntity.ok(Map.of(
            "category", category != null ? category : "",
            "prefix", prefix,
            "productId", nextId
        ));
    }

    @GetMapping("/check-id")
    public ResponseEntity<Map<String, Object>> checkProductId(
            @RequestParam String productId,
            @RequestParam(required = false) Long excludeId) {
        if (productId == null || productId.trim().isEmpty()) {
            return ResponseEntity.ok(Map.of("available", true, "productId", ""));
        }
        String trimmedId = productId.trim();
        Optional<Product> conflict = productRepository.findConflictingProduct(trimmedId, excludeId);
        if (conflict.isPresent()) {
            Product p = conflict.get();
            return ResponseEntity.ok(Map.of(
                "available", false,
                "productId", trimmedId,
                "conflictingProductId", p.getProductId() != null ? p.getProductId() : "",
                "conflictingProductName", p.getName() != null ? p.getName() : "",
                "conflictingCategory", p.getCategory() != null ? p.getCategory() : "",
                "message", "Product ID '" + trimmedId + "' is already in use by '" + p.getName() + "'."
            ));
        } else {
            return ResponseEntity.ok(Map.of(
                "available", true,
                "productId", trimmedId
            ));
        }
    }

    @PostMapping
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> createProduct(@Valid @RequestBody Product product) {
        // Auto-assign Product ID if not provided or empty
        if (product.getProductId() == null || product.getProductId().trim().isEmpty()) {
            List<String> activeIds = productRepository.findAllActiveProductIds();
            product.setProductId(ProductIdGenerator.generateNextProductId(product.getCategory(), activeIds));
        } else {
            product.setProductId(product.getProductId().trim());
        }

        // Validate uniqueness against non-draft products
        Optional<Product> conflict = productRepository.findConflictingProduct(product.getProductId(), null);
        if (conflict.isPresent()) {
            Product existing = conflict.get();
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                        "status", 409,
                        "error", "CONFLICT",
                        "conflictingProductId", existing.getProductId() != null ? existing.getProductId() : "",
                        "conflictingProductName", existing.getName() != null ? existing.getName() : "",
                        "message", "Product ID '" + product.getProductId() + "' is already in use by product '" + existing.getName() + "'. Please change the product ID."
                    ));
        }

        Product savedProduct = productRepository.save(product);
        updateStallAssociations(savedProduct, product.getStalls());
        
        if (savedProduct.isDraft()) {
            notificationService.createNotification(
                "Draft Product Created",
                "A new product draft '" + savedProduct.getName() + "' has been created and requires review before publishing.",
                "PRODUCT",
                "/inventory/products"
            );
        }
        
        return ResponseEntity.ok(productRepository.findById(savedProduct.getId()).orElse(savedProduct));
    }

    @PutMapping("/{id}")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> updateProduct(@PathVariable Long id, @Valid @RequestBody Product productDetails) {
        String newProductId = productDetails.getProductId() != null ? productDetails.getProductId().trim() : null;
        if (newProductId != null && !newProductId.isEmpty()) {
            Optional<Product> conflict = productRepository.findConflictingProduct(newProductId, id);
            if (conflict.isPresent()) {
                Product existing = conflict.get();
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of(
                            "status", 409,
                            "error", "CONFLICT",
                            "conflictingProductId", existing.getProductId() != null ? existing.getProductId() : "",
                            "conflictingProductName", existing.getName() != null ? existing.getName() : "",
                            "message", "Product ID '" + newProductId + "' is already in use by product '" + existing.getName() + "'. Please change the product ID."
                        ));
            }
        }

        return productRepository.findById(id)
                .map(product -> {
                    product.setProductId(newProductId);
                    product.setName(productDetails.getName());
                    product.setCategory(productDetails.getCategory());
                    product.setDescription(productDetails.getDescription());
                    product.setBasePrice(productDetails.getBasePrice());
                    product.setPrice(productDetails.getPrice());
                    product.setOfferPrice(productDetails.getOfferPrice());
                    product.setDiscountPercent(productDetails.getDiscountPercent());
                    product.setDiscountAmount(productDetails.getDiscountAmount());
                    product.setCounter(productDetails.getCounter());
                    product.setTag(productDetails.getTag());
                    product.setParcelCharges(productDetails.getParcelCharges());
                    product.setBarcode(productDetails.getBarcode());
                    product.setAttributesOptional(productDetails.isAttributesOptional());
                    product.setVeg(productDetails.isVeg());
                    product.setHasAllergy(productDetails.isHasAllergy());
                    product.setParcelNotAllowed(productDetails.isParcelNotAllowed());
                    product.setParcellable(productDetails.isParcellable());
                    product.setSessionOptional(productDetails.isSessionOptional());
                    
                    product.getSessions().clear();
                    if (productDetails.getSessions() != null) {
                        product.getSessions().addAll(productDetails.getSessions());
                    }
                    
                    if (product.getImageData() != null && !product.getImageData().equals(productDetails.getImageData())) {
                        foodImageService.deleteImageFile(product.getImageData());
                    }
                    product.setImageData(productDetails.getImageData());
                    product.setActive(productDetails.isActive());
                    product.setStock(productDetails.getStock());
                    
                    Product updated = productRepository.save(product);
                    updateStallAssociations(updated, productDetails.getStalls());
                    
                    // Broadcast update
                    stockUpdateController.broadcastStockUpdate(updated.getId(), updated.getStock());
                    
                    return ResponseEntity.ok(productRepository.findById(updated.getId()).orElse(updated));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    private void updateStallAssociations(Product product, List<com.rit.canteen.sales.model.Stall> assignedStalls) {
        // Remove product from all stalls currently associated
        List<com.rit.canteen.sales.model.Stall> allStalls = stallRepository.findAll();
        for (com.rit.canteen.sales.model.Stall stall : allStalls) {
            if (stall.getProducts() != null && stall.getProducts().removeIf(p -> p.getId().equals(product.getId()))) {
                stallRepository.save(stall);
            }
        }

        // Add product to the newly assigned stalls
        if (assignedStalls != null) {
            for (com.rit.canteen.sales.model.Stall assignedStall : assignedStalls) {
                stallRepository.findById(assignedStall.getId()).ifPresent(stall -> {
                    if (stall.getProducts() == null) {
                        stall.setProducts(new java.util.ArrayList<>());
                    }
                    if (stall.getProducts().stream().noneMatch(p -> p.getId().equals(product.getId()))) {
                        stall.getProducts().add(product);
                        stallRepository.save(stall);
                    }
                });
            }
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id) {
        return productRepository.findById(id)
                .map(product -> {
                    if (product.getImageData() != null) {
                        foodImageService.deleteImageFile(product.getImageData());
                    }
                    productRepository.delete(product);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/toggle-stock")
    public ResponseEntity<Product> toggleStock(@PathVariable Long id) {
        return productRepository.findById(id)
                .map(product -> {
                    Integer currentStock = product.getStock() != null ? product.getStock() : 0;
                    product.setStock(currentStock > 0 ? 0 : 99); // Toggle between Out of Stock and In Stock
                    Product saved = productRepository.save(product);
                    stockUpdateController.broadcastStockUpdate(saved.getId(), saved.getStock());
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/stock-adjust")
    public ResponseEntity<Product> adjustStock(@PathVariable Long id, @RequestParam int delta) {
        return productRepository.findById(id)
                .map(product -> {
                    int currentStock = product.getStock() != null ? product.getStock() : 0;
                    product.setStock(Math.max(0, currentStock + delta));
                    Product saved = productRepository.save(product);
                    stockUpdateController.broadcastStockUpdate(saved.getId(), saved.getStock());
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/batch-assign-category")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<Void> batchAssignCategory(@RequestBody java.util.Map<String, Object> payload) {
        String categoryName = (String) payload.get("categoryName");
        List<Integer> productIds = (List<Integer>) payload.get("productIds");
        
        if (categoryName == null || productIds == null) return ResponseEntity.badRequest().build();
        
        for (Integer id : productIds) {
            productRepository.findById(id.longValue()).ifPresent(p -> {
                p.setCategory(categoryName);
                productRepository.save(p);
            });
        }
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{id}/publish")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<Product> publishProduct(@PathVariable Long id, @RequestBody Product productDetails) {
        return productRepository.findById(id)
                .map(product -> {
                    String finalProductId = productDetails.getProductId();
                    
                    // If it's a draft ID or blank, try to find an existing live product by name first
                    if (finalProductId == null || finalProductId.startsWith("DRAFT-") || finalProductId.isEmpty()) {
                        List<Product> nameMatches = productRepository.findByNameRobust(productDetails.getName());
                        if (!nameMatches.isEmpty()) {
                            finalProductId = nameMatches.get(0).getProductId();
                        }
                    }
                    
                    // If still a draft ID or blank, generate a new category-based ID
                    if (finalProductId == null || finalProductId.startsWith("DRAFT-") || finalProductId.isEmpty()) {
                        List<String> activeIds = productRepository.findAllActiveProductIds();
                        finalProductId = ProductIdGenerator.generateNextProductId(productDetails.getCategory(), activeIds);
                    }

                    // Check if a live product with this ID already exists (to merge)
                    final String targetId = finalProductId;
                    java.util.Optional<Product> existingLive = productRepository.findByProductIdRobust(targetId);

                    if (existingLive.isPresent()) {
                        Product live = existingLive.get();
                        // MERGE: Update stock and other details
                        live.setStock((live.getStock() != null ? live.getStock() : 0) + (productDetails.getStock() != null ? productDetails.getStock() : 0));
                        live.setName(productDetails.getName());
                        live.setCategory(productDetails.getCategory());
                        live.setDescription(productDetails.getDescription());
                        live.setBasePrice(productDetails.getBasePrice());
                        live.setPrice(productDetails.getPrice());
                        live.setOfferPrice(productDetails.getOfferPrice());
                        live.setCounter(productDetails.getCounter());
                        live.setTag(productDetails.getTag());
                        live.setImageData(productDetails.getImageData());
                        live.setDraft(false);
                        live.setActive(true);
                        live.setParcellable(productDetails.isParcellable());
                        
                        Product savedLive = productRepository.save(live);
                        productRepository.delete(product); // Delete the draft
                        updateStallAssociations(savedLive, productDetails.getStalls());
                        return ResponseEntity.ok(productRepository.findById(savedLive.getId()).orElse(savedLive));
                    } else {
                        // CREATE/UPDATE as new live product
                        product.setName(productDetails.getName());
                        product.setProductId(finalProductId);
                        product.setCategory(productDetails.getCategory());
                        product.setDescription(productDetails.getDescription());
                        product.setBasePrice(productDetails.getBasePrice());
                        product.setPrice(productDetails.getPrice());
                        product.setOfferPrice(productDetails.getOfferPrice());
                        product.setCounter(productDetails.getCounter());
                        product.setTag(productDetails.getTag());
                        product.setBarcode(productDetails.getBarcode());
                        product.setImageData(productDetails.getImageData());
                        product.setStock(productDetails.getStock());
                        product.setParcellable(productDetails.isParcellable());
                        
                        product.getSessions().clear();
                        if (productDetails.getSessions() != null) {
                            product.getSessions().addAll(productDetails.getSessions());
                        }
                        
                        // Finalize
                        product.setDraft(false);
                        product.setActive(true);
                        
                        Product updated = productRepository.save(product);
                        updateStallAssociations(updated, productDetails.getStalls());
                        
                        notificationService.createNotification(
                            "Product Published",
                            "Product '" + productDetails.getName() + "' is now live in the inventory with ID: " + finalProductId,
                            "PRODUCT",
                            "/inventory/products"
                        );

                        return ResponseEntity.ok(productRepository.findById(updated.getId()).orElse(updated));
                    }
                })
                .orElse(ResponseEntity.notFound().build());
    }
}

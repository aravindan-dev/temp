package com.rit.canteen.sales.controller;

import com.rit.canteen.sales.service.FoodImageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/products/images")
public class FoodImageController {

    @Autowired
    private FoodImageService foodImageService;

    @GetMapping("/search")
    public ResponseEntity<List<Map<String, String>>> searchImages(@RequestParam(value = "q", required = false) String query) {
        if (query == null || query.trim().isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        List<Map<String, String>> images = foodImageService.searchImages(query.trim());
        return ResponseEntity.ok(images);
    }

    @PostMapping("/download")
    public ResponseEntity<?> downloadImage(@RequestBody Map<String, String> payload) {
        String imageUrl = payload.get("imageUrl");
        String productName = payload.get("productName");

        if (imageUrl == null || imageUrl.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "imageUrl is required"));
        }

        try {
            String savedRelativePath = foodImageService.downloadAndSaveImage(imageUrl, productName);
            return ResponseEntity.ok(Map.of(
                "success", true,
                "relativePath", savedRelativePath,
                "imageUrl", savedRelativePath
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to download image: " + e.getMessage()));
        }
    }

    @DeleteMapping("/delete")
    public ResponseEntity<?> deleteImage(
            @RequestParam(value = "imageUrl", required = false) String paramUrl,
            @RequestBody(required = false) Map<String, String> body) {
        String targetUrl = paramUrl;
        if ((targetUrl == null || targetUrl.trim().isEmpty()) && body != null) {
            targetUrl = body.get("imageUrl");
        }

        if (targetUrl == null || targetUrl.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "imageUrl parameter or body required"));
        }

        boolean deleted = foodImageService.deleteImageFile(targetUrl);
        return ResponseEntity.ok(Map.of("success", true, "deleted", deleted));
    }
}

package com.rit.canteen.sales.service;

import org.junit.jupiter.api.Test;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

public class FoodImageServiceTest {

    @Test
    public void testSearchImagesReturnsResults() {
        FoodImageService service = new FoodImageService();
        List<Map<String, String>> images = service.searchImages("Masala Dosa");
        assertNotNull(images);
        assertFalse(images.isEmpty(), "Image search should return results for a common food item");
        Map<String, String> first = images.get(0);
        assertTrue(first.containsKey("url"));
        assertTrue(first.containsKey("thumbnail"));
    }

    @Test
    public void testDownloadAndSaveAndAutoDelete() throws Exception {
        FoodImageService service = new FoodImageService();
        List<Map<String, String>> images = service.searchImages("Tea");
        assertFalse(images.isEmpty());

        String sourceUrl = images.get(0).get("thumbnail");
        String relativePath = service.downloadAndSaveImage(sourceUrl, "Tea");

        assertNotNull(relativePath);
        assertTrue(relativePath.startsWith("/uploads/food-images/"));

        Path fullPath = service.getFoodImagesDir().resolve(relativePath.substring("/uploads/food-images/".length()));
        assertTrue(Files.exists(fullPath), "Saved image file must exist on disk");

        // Now test deleting it
        boolean deleted = service.deleteImageFile(relativePath);
        assertTrue(deleted, "Image file should be successfully deleted");
        assertFalse(Files.exists(fullPath), "Deleted image must no longer exist on disk");
    }
}

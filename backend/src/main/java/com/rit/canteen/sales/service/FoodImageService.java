package com.rit.canteen.sales.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class FoodImageService {

    private static final Logger logger = LoggerFactory.getLogger(FoodImageService.class);
    private static final String FOOD_IMAGES_SUBDIR = "food-images";
    private static final String UPLOAD_BASE_DIR = "uploads";

    private final Path foodImagesDir;

    public FoodImageService() {
        this.foodImagesDir = Paths.get(UPLOAD_BASE_DIR, FOOD_IMAGES_SUBDIR).toAbsolutePath().normalize();
        try {
            if (!Files.exists(this.foodImagesDir)) {
                Files.createDirectories(this.foodImagesDir);
            }
        } catch (Exception e) {
            logger.error("Could not initialize food-images directory: {}", e.getMessage());
        }
    }

    public Path getFoodImagesDir() {
        return foodImagesDir;
    }

    /**
     * Scrapes image results from web search (Google / Bing fallback).
     */
    public List<Map<String, String>> searchImages(String query) {
        if (query == null || query.trim().isEmpty()) {
            return Collections.emptyList();
        }

        String trimmed = query.trim();
        List<Map<String, String>> results = new ArrayList<>();
        Set<String> seenUrls = new HashSet<>();

        // 1. Primary Scrape: Search with standard food-optimized query
        String searchQuery = trimmed;
        if (!searchQuery.toLowerCase().contains("food") && !searchQuery.toLowerCase().contains("dish") && !searchQuery.toLowerCase().contains("recipe")) {
            searchQuery += " food dish";
        }

        try {
            String bingUrl = "https://www.bing.com/images/search?q=" + URLEncoder.encode(searchQuery, StandardCharsets.UTF_8) + "&form=HDRSC2&first=1";
            HttpURLConnection conn = (HttpURLConnection) new URL(bingUrl).openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(6000);
            conn.setReadTimeout(6000);
            conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36");
            conn.setRequestProperty("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");
            conn.setRequestProperty("Accept-Language", "en-US,en;q=0.9");

            if (conn.getResponseCode() == 200) {
                ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                try (InputStream in = conn.getInputStream()) {
                    byte[] data = new byte[8192];
                    int nRead;
                    while ((nRead = in.read(data, 0, data.length)) != -1) {
                        buffer.write(data, 0, nRead);
                    }
                }
                String html = buffer.toString(StandardCharsets.UTF_8);

                // Extract image URLs from bing iusc m attributes
                Pattern pattern = Pattern.compile("class=\"iusc\"[^>]*m=\"([^\"]+)\"");
                Matcher matcher = pattern.matcher(html);

                while (matcher.find() && results.size() < 24) {
                    String rawJson = matcher.group(1).replace("&quot;", "\"").replace("&amp;", "&");
                    String murl = extractJsonField(rawJson, "murl");
                    String turl = extractJsonField(rawJson, "turl");
                    String title = extractJsonField(rawJson, "t");

                    if (murl != null && !murl.isEmpty() && !seenUrls.contains(murl)) {
                        seenUrls.add(murl);
                        Map<String, String> item = new HashMap<>();
                        item.put("url", murl);
                        item.put("thumbnail", turl != null && !turl.isEmpty() ? turl : murl);
                        item.put("title", title != null && !title.isEmpty() ? title : trimmed);
                        results.add(item);
                    }
                }
            }
        } catch (Exception e) {
            logger.warn("Primary image search encounter: {}", e.getMessage());
        }

        // 2. Secondary Scrape: If results are low, attempt Google Images HTML scrape
        if (results.size() < 5) {
            try {
                String googleUrl = "https://www.google.com/search?q=" + URLEncoder.encode(searchQuery, StandardCharsets.UTF_8) + "&tbm=isch&safe=active";
                HttpURLConnection gConn = (HttpURLConnection) new URL(googleUrl).openConnection();
                gConn.setRequestMethod("GET");
                gConn.setConnectTimeout(6000);
                gConn.setReadTimeout(6000);
                gConn.setRequestProperty("User-Agent", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36");

                if (gConn.getResponseCode() == 200) {
                    ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                    try (InputStream in = gConn.getInputStream()) {
                        byte[] data = new byte[8192];
                        int nRead;
                        while ((nRead = in.read(data, 0, data.length)) != -1) {
                            buffer.write(data, 0, nRead);
                        }
                    }
                    String gHtml = buffer.toString(StandardCharsets.UTF_8);
                    Pattern gPattern = Pattern.compile("https://encrypted-tbn0\\.gstatic\\.com/images\\?q=tbn:[a-zA-Z0-9_\\-]+");
                    Matcher gMatcher = gPattern.matcher(gHtml);
                    while (gMatcher.find() && results.size() < 24) {
                        String imgUrl = gMatcher.group(0);
                        if (!seenUrls.contains(imgUrl)) {
                            seenUrls.add(imgUrl);
                            Map<String, String> item = new HashMap<>();
                            item.put("url", imgUrl);
                            item.put("thumbnail", imgUrl);
                            item.put("title", trimmed);
                            results.add(item);
                        }
                    }
                }
            } catch (Exception e) {
                logger.debug("Google scrape fallback notice: {}", e.getMessage());
            }
        }

        return results;
    }

    private String extractJsonField(String json, String field) {
        Pattern pattern = Pattern.compile("\"" + Pattern.quote(field) + "\"\\s*:\\s*\"([^\"]+)\"");
        Matcher matcher = pattern.matcher(json);
        if (matcher.find()) {
            return matcher.group(1).replace("\\/", "/");
        }
        return null;
    }

    /**
     * Downloads an image from the provided URL, validates it, and saves it to the separate food-images directory.
     * Returns the relative web path (e.g. /uploads/food-images/food_xxxx.jpg).
     */
    public String downloadAndSaveImage(String imageUrl, String productName) throws Exception {
        if (imageUrl == null || imageUrl.trim().isEmpty()) {
            throw new IllegalArgumentException("Image URL cannot be empty");
        }

        String targetUrl = imageUrl.trim();

        // If it's already a local saved food image, return as-is
        if (targetUrl.contains("/uploads/food-images/")) {
            int idx = targetUrl.indexOf("/uploads/food-images/");
            return targetUrl.substring(idx);
        }

        HttpURLConnection conn = (HttpURLConnection) new URL(targetUrl).openConnection();
        conn.setRequestMethod("GET");
        conn.setConnectTimeout(8000);
        conn.setReadTimeout(12000);
        conn.setInstanceFollowRedirects(true);
        conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36");
        conn.setRequestProperty("Accept", "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8");

        int status = conn.getResponseCode();
        if (status != HttpURLConnection.HTTP_OK) {
            throw new RuntimeException("Failed to download image from source URL. HTTP status: " + status);
        }

        String contentType = conn.getContentType();
        String extension = ".jpg";
        if (contentType != null) {
            if (contentType.contains("png")) extension = ".png";
            else if (contentType.contains("webp")) extension = ".webp";
            else if (contentType.contains("gif")) extension = ".gif";
            else if (contentType.contains("jpeg") || contentType.contains("jpg")) extension = ".jpg";
        }

        // Read image bytes
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        try (InputStream in = conn.getInputStream()) {
            byte[] data = new byte[8192];
            int nRead;
            long total = 0;
            while ((nRead = in.read(data, 0, data.length)) != -1) {
                total += nRead;
                if (total > 15 * 1024 * 1024) { // 15MB limit
                    throw new RuntimeException("Image file size exceeds maximum limit of 15MB");
                }
                buffer.write(data, 0, nRead);
            }
        }

        byte[] imageBytes = buffer.toByteArray();
        if (imageBytes.length == 0) {
            throw new RuntimeException("Downloaded image is empty");
        }

        // Clean product name for filename slug
        String slug = "";
        if (productName != null && !productName.trim().isEmpty()) {
            slug = productName.trim().toLowerCase().replaceAll("[^a-z0-9]", "_").replaceAll("_+", "_");
            if (slug.length() > 20) {
                slug = slug.substring(0, 20);
            }
            if (!slug.isEmpty() && !slug.endsWith("_")) {
                slug += "_";
            }
        }

        String uniqueFilename = "food_" + slug + UUID.randomUUID().toString().substring(0, 8) + extension;
        Path destination = this.foodImagesDir.resolve(uniqueFilename).normalize();

        // Security check against directory traversal
        if (!destination.startsWith(this.foodImagesDir)) {
            throw new SecurityException("Invalid target destination path");
        }

        Files.write(destination, imageBytes);
        logger.info("Successfully downloaded and saved food image: {}", destination);

        return "/uploads/food-images/" + uniqueFilename;
    }

    /**
     * Automatically deletes a saved image from the food-images directory.
     */
    public boolean deleteImageFile(String imageUrlOrPath) {
        if (imageUrlOrPath == null || imageUrlOrPath.trim().isEmpty()) {
            return false;
        }

        try {
            String pathStr = imageUrlOrPath.trim();
            // We only delete images managed inside /uploads/food-images/
            if (!pathStr.contains("/uploads/food-images/") && !pathStr.contains("food-images/")) {
                return false;
            }

            // Extract file name
            int lastSlash = pathStr.lastIndexOf('/');
            if (lastSlash < 0) {
                lastSlash = pathStr.lastIndexOf('\\');
            }
            String fileName = lastSlash >= 0 ? pathStr.substring(lastSlash + 1) : pathStr;

            // Strip query params if any
            if (fileName.contains("?")) {
                fileName = fileName.substring(0, fileName.indexOf('?'));
            }

            if (fileName.isEmpty() || fileName.equals(".") || fileName.equals("..")) {
                return false;
            }

            Path targetFile = this.foodImagesDir.resolve(fileName).normalize();

            // Guard against traversal
            if (!targetFile.startsWith(this.foodImagesDir)) {
                logger.warn("Refusing to delete image outside food-images dir: {}", targetFile);
                return false;
            }

            boolean deleted = Files.deleteIfExists(targetFile);
            if (deleted) {
                logger.info("Deleted food image file from directory: {}", targetFile);
            }
            return deleted;
        } catch (Exception e) {
            logger.error("Failed to delete food image file: {}", e.getMessage());
            return false;
        }
    }
}

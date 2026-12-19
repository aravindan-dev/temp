package com.rit.canteen.sales.util;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class ProductIdGenerator {

    private static final Map<String, String> KNOWN_PREFIXES = new HashMap<>();

    static {
        KNOWN_PREFIXES.put("BREAK FAST", "BF");
        KNOWN_PREFIXES.put("BREAKFAST", "BF");
        KNOWN_PREFIXES.put("LUNCH", "L");
        KNOWN_PREFIXES.put("SNACKS", "SN");
        KNOWN_PREFIXES.put("SNACK", "SN");
        KNOWN_PREFIXES.put("SNACKS QUICK BITES", "SN");
        KNOWN_PREFIXES.put("FRUIT JUICES", "FJ");
        KNOWN_PREFIXES.put("FRUIT JUICE", "FJ");
        KNOWN_PREFIXES.put("JUICES", "FJ");
        KNOWN_PREFIXES.put("JUICE", "FJ");
        KNOWN_PREFIXES.put("BEVERAGES", "BV");
        KNOWN_PREFIXES.put("BEVERAGES DRINKS", "BV");
        KNOWN_PREFIXES.put("DRINKS", "BV");
        KNOWN_PREFIXES.put("FAST FOOD", "FF");
        KNOWN_PREFIXES.put("FASTFOOD", "FF");
        KNOWN_PREFIXES.put("INDIAN MAIN COURSE", "IMC");
        KNOWN_PREFIXES.put("MAIN COURSE", "IMC");
        KNOWN_PREFIXES.put("CHINESE", "CH");
        KNOWN_PREFIXES.put("HEALTHY SALADS", "HS");
        KNOWN_PREFIXES.put("SALADS", "HS");
        KNOWN_PREFIXES.put("SALAD", "HS");
        KNOWN_PREFIXES.put("BAKERY SWEETS", "BS");
        KNOWN_PREFIXES.put("BAKERY", "BS");
        KNOWN_PREFIXES.put("SWEETS", "BS");
        KNOWN_PREFIXES.put("SWEET", "BS");
        KNOWN_PREFIXES.put("DESSERTS", "DS");
        KNOWN_PREFIXES.put("DESSERT", "DS");
        KNOWN_PREFIXES.put("DINNER", "DN");
        KNOWN_PREFIXES.put("HOT BEVERAGES", "TC");
        KNOWN_PREFIXES.put("TEA COFFEE", "TC");
        KNOWN_PREFIXES.put("ICE CREAM", "IC");
        KNOWN_PREFIXES.put("ICE CREAMS", "IC");
        KNOWN_PREFIXES.put("CHAAT", "CT");
        KNOWN_PREFIXES.put("CHATS", "CT");
        KNOWN_PREFIXES.put("SOUTH INDIAN", "SI");
        KNOWN_PREFIXES.put("NORTH INDIAN", "NI");
    }

    private static final Set<String> STOP_WORDS = new HashSet<>(
            Arrays.asList("AND", "WITH", "FOR", "OF", "THE", "IN", "A", "AN")
    );

    /**
     * Extracts a standardized prefix based on category name.
     */
    public static String getCategoryPrefix(String category) {
        if (category == null || category.trim().isEmpty()) {
            return "PRD";
        }

        String cleaned = category.trim().toUpperCase()
                .replaceAll("[^A-Z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();

        if (cleaned.isEmpty()) {
            return "PRD";
        }

        if (KNOWN_PREFIXES.containsKey(cleaned)) {
            return KNOWN_PREFIXES.get(cleaned);
        }

        // Check if starts with known keywords
        if (cleaned.startsWith("BREAK FAST") || cleaned.startsWith("BREAKFAST")) return "BF";
        if (cleaned.startsWith("LUNCH")) return "L";
        if (cleaned.startsWith("SNACK")) return "SN";
        if (cleaned.startsWith("FRUIT JUICE") || cleaned.startsWith("JUICE")) return "FJ";

        // Dynamic fallback
        String[] words = cleaned.split(" ");
        List<String> validWords = new ArrayList<>();
        for (String w : words) {
            if (!w.isEmpty() && !STOP_WORDS.contains(w)) {
                validWords.add(w);
            }
        }

        if (validWords.size() >= 2) {
            StringBuilder sb = new StringBuilder();
            int count = Math.min(validWords.size(), 4);
            for (int i = 0; i < count; i++) {
                sb.append(validWords.get(i).charAt(0));
            }
            return sb.toString();
        } else if (validWords.size() == 1) {
            String word = validWords.get(0);
            if (word.length() == 1) {
                return word;
            }
            return word.substring(0, Math.min(2, word.length()));
        }

        return "PRD";
    }

    /**
     * Generates next sequential product ID formatted as <PREFIX><3-digit number> (e.g. BF001, BF027, L001).
     */
    public static String generateNextProductId(String category, Collection<String> existingProductIds) {
        String prefix = getCategoryPrefix(category);
        Pattern pattern = Pattern.compile("(?i)^" + Pattern.quote(prefix) + "(\\d+)$");

        int maxNum = 0;
        Set<Integer> usedNums = new HashSet<>();
        Set<String> usedIdsNormalized = new HashSet<>();

        if (existingProductIds != null) {
            for (String id : existingProductIds) {
                if (id == null) continue;
                String trimmed = id.trim();
                usedIdsNormalized.add(trimmed.toUpperCase());

                Matcher matcher = pattern.matcher(trimmed);
                if (matcher.matches()) {
                    try {
                        int num = Integer.parseInt(matcher.group(1));
                        usedNums.add(num);
                        if (num > maxNum) {
                            maxNum = num;
                        }
                    } catch (NumberFormatException ignored) {}
                }
            }
        }

        int candidate = maxNum + 1;
        if (candidate < 1) candidate = 1;

        while (usedNums.contains(candidate)) {
            candidate++;
        }

        String formatted = prefix + String.format("%03d", candidate);
        // Double-check against whole list in case of case-insensitive conflict
        while (usedIdsNormalized.contains(formatted.toUpperCase())) {
            candidate++;
            formatted = prefix + String.format("%03d", candidate);
        }

        return formatted;
    }
}

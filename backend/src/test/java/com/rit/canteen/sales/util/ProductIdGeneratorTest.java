package com.rit.canteen.sales.util;

import org.junit.jupiter.api.Test;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class ProductIdGeneratorTest {

    @Test
    public void testCategoryPrefixes() {
        assertEquals("BF", ProductIdGenerator.getCategoryPrefix("BREAK FAST"));
        assertEquals("BF", ProductIdGenerator.getCategoryPrefix("Break Fast"));
        assertEquals("BF", ProductIdGenerator.getCategoryPrefix("Breakfast"));
        assertEquals("BF", ProductIdGenerator.getCategoryPrefix("BREAK_FAST"));

        assertEquals("L", ProductIdGenerator.getCategoryPrefix("LUNCH"));
        assertEquals("L", ProductIdGenerator.getCategoryPrefix("Lunch"));

        assertEquals("SN", ProductIdGenerator.getCategoryPrefix("SNACKS"));
        assertEquals("SN", ProductIdGenerator.getCategoryPrefix("Snacks"));
        assertEquals("SN", ProductIdGenerator.getCategoryPrefix("Snack"));
        assertEquals("SN", ProductIdGenerator.getCategoryPrefix("Snacks & Quick Bites"));

        assertEquals("FJ", ProductIdGenerator.getCategoryPrefix("FRUIT JUICES"));
        assertEquals("FJ", ProductIdGenerator.getCategoryPrefix("Fruit Juices"));
        assertEquals("FJ", ProductIdGenerator.getCategoryPrefix("Fruit Juice"));
        assertEquals("FJ", ProductIdGenerator.getCategoryPrefix("Juices"));

        assertEquals("BV", ProductIdGenerator.getCategoryPrefix("Beverages & Drinks"));
        assertEquals("FF", ProductIdGenerator.getCategoryPrefix("Fast Food"));
        assertEquals("IMC", ProductIdGenerator.getCategoryPrefix("Indian Main Course"));
        assertEquals("CH", ProductIdGenerator.getCategoryPrefix("Chinese"));
        assertEquals("HS", ProductIdGenerator.getCategoryPrefix("Healthy & Salads"));
        assertEquals("BS", ProductIdGenerator.getCategoryPrefix("Bakery & Sweets"));
        assertEquals("DS", ProductIdGenerator.getCategoryPrefix("Desserts"));
        assertEquals("DN", ProductIdGenerator.getCategoryPrefix("Dinner"));
        assertEquals("TC", ProductIdGenerator.getCategoryPrefix("Tea & Coffee"));
        assertEquals("IC", ProductIdGenerator.getCategoryPrefix("Ice Cream"));
        assertEquals("CT", ProductIdGenerator.getCategoryPrefix("Chaat"));
    }

    @Test
    public void testSequentialIdGenerationFromSpreadsheet() {
        // Breakfast items from spreadsheet: BF001 up to BF026
        List<String> breakfastIds = Arrays.asList(
                "BF001", "BF002", "BF003", "BF005", "BF006", "BF007", "BF008", "BF009",
                "BF010", "BF011", "BF013", "BF014", "BF015", "BF016", "BF017", "BF018",
                "BF020", "BF021", "BF023", "BF025", "BF026"
        );
        assertEquals("BF027", ProductIdGenerator.generateNextProductId("BREAK FAST", breakfastIds));

        // Lunch items from spreadsheet: L002 up to L017
        List<String> lunchIds = Arrays.asList(
                "L002", "L003", "L005", "L006", "L008", "L009", "L010", "L011",
                "L012", "L013", "L014", "L015", "L016", "L017"
        );
        assertEquals("L018", ProductIdGenerator.generateNextProductId("LUNCH", lunchIds));

        // Empty catalog: starts from 001
        assertEquals("BF001", ProductIdGenerator.generateNextProductId("BREAK FAST", Collections.emptyList()));
        assertEquals("L001", ProductIdGenerator.generateNextProductId("LUNCH", Collections.emptyList()));
        assertEquals("SN001", ProductIdGenerator.generateNextProductId("SNACKS", Collections.emptyList()));
        assertEquals("FJ001", ProductIdGenerator.generateNextProductId("FRUIT JUICES", Collections.emptyList()));
    }

    @Test
    public void testCollisionAvoidance() {
        // If candidate BF002 already exists manually
        List<String> existing = Arrays.asList("BF001", "BF002");
        assertEquals("BF003", ProductIdGenerator.generateNextProductId("BREAK FAST", existing));

        // If BF003 also exists in other records
        existing = Arrays.asList("BF001", "BF002", "BF003");
        assertEquals("BF004", ProductIdGenerator.generateNextProductId("BREAK FAST", existing));
    }
}

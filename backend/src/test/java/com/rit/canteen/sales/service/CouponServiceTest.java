package com.rit.canteen.sales.service;

import com.rit.canteen.sales.client.RitzTokenRemoteClient;
import com.rit.canteen.sales.model.CouponCode;
import com.rit.canteen.sales.model.User;
import com.rit.canteen.sales.repository.CouponRepository;
import com.rit.canteen.sales.repository.CouponRedemptionRepository;
import com.rit.canteen.sales.repository.UserRepository;
import com.rit.canteen.sales.repository.TokenTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

public class CouponServiceTest {

    private RitzTokenRemoteClient remoteClient;
    private UserRepository userRepository;
    private TokenTransactionRepository transactionRepository;
    private JdbcTemplate jdbcTemplate;
    private TokenService tokenService;

    @BeforeEach
    public void setup() {
        remoteClient = mock(RitzTokenRemoteClient.class);
        userRepository = mock(UserRepository.class);
        transactionRepository = mock(TokenTransactionRepository.class);
        jdbcTemplate = mock(JdbcTemplate.class);

        tokenService = new TokenService();
        ReflectionTestUtils.setField(tokenService, "remoteClient", remoteClient);
        ReflectionTestUtils.setField(tokenService, "userRepository", userRepository);
        ReflectionTestUtils.setField(tokenService, "transactionRepository", transactionRepository);
        ReflectionTestUtils.setField(tokenService, "jdbcTemplate", jdbcTemplate);
    }

    @Test
    public void testCleanBaseUrlInRitzTokenRemoteClient() {
        RitzTokenRemoteClient client = new RitzTokenRemoteClient(new RestTemplateBuilder());

        ReflectionTestUtils.setField(client, "baseUrl", "https://ritz.rit-services.in/api/v1/tokens");
        assertEquals("https://ritz.rit-services.in", client.getCleanBaseUrl());

        ReflectionTestUtils.setField(client, "baseUrl", "http://localhost:8085/api/v1/tokens/");
        assertEquals("http://localhost:8085", client.getCleanBaseUrl());

        ReflectionTestUtils.setField(client, "baseUrl", "https://ritz.rit-services.in");
        assertEquals("https://ritz.rit-services.in", client.getCleanBaseUrl());
    }

    @Test
    public void testCouponCodeEntityDefaults() {
        CouponCode coupon = new CouponCode();
        coupon.setCode("  fest2026  ");
        coupon.setRewardAmount(new BigDecimal("150.00"));
        coupon.setMaxClaims(50);
        coupon.setExpiryDate(LocalDateTime.now().plusDays(7));

        // Trigger onCreate
        ReflectionTestUtils.invokeMethod(coupon, "onCreate");

        assertEquals("FEST2026", coupon.getCode());
        assertEquals(0, coupon.getCurrentClaims());
        assertTrue(coupon.getIsActive());
        assertNotNull(coupon.getCreatedAt());
    }

    @Test
    public void testTokenServiceTopUpCommunicatesWithRitzServer() {
        User user = new User();
        user.setId(101L);
        user.setName("Sidharth");
        user.setMobileNumber("9876543210");
        user.setRitzTokenBalance(new BigDecimal("50.00"));

        when(userRepository.findByIdWithLock(101L)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When remote client is enabled, it should communicate with ritz server
        when(remoteClient.isEnabled()).thenReturn(true);
        when(remoteClient.topUp(eq(101L), eq("Sidharth"), eq("9876543210"), eq(new BigDecimal("100.00")), eq("COUPON-FEST2026"), anyString()))
                .thenReturn(Map.of("success", true, "newBalance", 150.00, "amountCredited", 100));

        User updated = tokenService.topUp(101L, new BigDecimal("100.00"), "COUPON-FEST2026");

        assertNotNull(updated);
        assertEquals(0, new BigDecimal("150.00").compareTo(updated.getRitzTokenBalance()));

        // Verify remote communication occurred
        verify(remoteClient, times(1)).topUp(eq(101L), eq("Sidharth"), eq("9876543210"), eq(new BigDecimal("100.00")), eq("COUPON-FEST2026"), anyString());
        // Verify transaction logged
        verify(transactionRepository, times(1)).save(any());
    }

    @Test
    public void testTokenServiceTopUpFallbackWhenRitzServerFails() {
        User user = new User();
        user.setId(102L);
        user.setName("John");
        user.setMobileNumber("9876500000");
        user.setRitzTokenBalance(new BigDecimal("20.00"));

        when(userRepository.findByIdWithLock(102L)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // When remote client fails
        when(remoteClient.isEnabled()).thenReturn(true);
        when(remoteClient.topUp(anyLong(), anyString(), anyString(), any(), anyString(), anyString()))
                .thenThrow(new RuntimeException("Network timeout"));

        User updated = tokenService.topUp(102L, new BigDecimal("50.00"), "COUPON-SAVE50");

        assertNotNull(updated);
        // Fallback: 20 + 50 = 70
        assertEquals(0, new BigDecimal("70.00").compareTo(updated.getRitzTokenBalance()));
        verify(transactionRepository, times(1)).save(any());
    }
}

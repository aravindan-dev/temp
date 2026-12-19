package com.rit.canteen.sales.repository;

import com.rit.canteen.sales.model.PaymentSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentSessionRepository extends JpaRepository<PaymentSession, Long> {
    Optional<PaymentSession> findByRazorpayOrderId(String razorpayOrderId);
    Optional<PaymentSession> findByRazorpayPaymentId(String razorpayPaymentId);
    boolean existsByRazorpayPaymentId(String razorpayPaymentId);
    List<PaymentSession> findByUserIdOrderByCreatedAtDesc(Long userId);
}

package com.rit.canteen.sales.repository;

import com.rit.canteen.sales.model.DeveloperApiLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeveloperApiLogRepository extends JpaRepository<DeveloperApiLog, Long> {
    Page<DeveloperApiLog> findByUserIdAndUserType(Long userId, String userType, Pageable pageable);
}

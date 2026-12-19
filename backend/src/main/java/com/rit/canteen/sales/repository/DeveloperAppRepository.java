package com.rit.canteen.sales.repository;

import com.rit.canteen.sales.model.DeveloperApp;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DeveloperAppRepository extends JpaRepository<DeveloperApp, Long> {
    List<DeveloperApp> findByUserIdAndUserType(Long userId, String userType);
}

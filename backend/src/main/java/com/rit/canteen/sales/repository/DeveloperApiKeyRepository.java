package com.rit.canteen.sales.repository;

import com.rit.canteen.sales.model.DeveloperApiKey;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DeveloperApiKeyRepository extends JpaRepository<DeveloperApiKey, Long> {
    Optional<DeveloperApiKey> findByApiKey(String apiKey);
    List<DeveloperApiKey> findByUserIdAndUserType(Long userId, String userType);
    long countByUserIdAndUserType(Long userId, String userType);
    List<DeveloperApiKey> findByAppId(Long appId);
    void deleteByAppId(Long appId);
}

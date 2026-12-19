package com.rit.canteen.sales.service;

import com.rit.canteen.sales.model.DeveloperApiKey;
import com.rit.canteen.sales.repository.DeveloperApiKeyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class DeveloperApiKeyService {

    @Autowired
    private DeveloperApiKeyRepository repository;

    @Transactional(readOnly = true)
    public List<DeveloperApiKey> getKeysForUser(Long userId, String userType) {
        return repository.findByUserIdAndUserType(userId, userType);
    }

    @Transactional
    public DeveloperApiKey createKey(Long userId, String userType, String ownerIdentifier, String name, boolean writeAccess, String permissions) {
        return createKey(userId, userType, ownerIdentifier, name, writeAccess, permissions, null);
    }

    @Transactional
    public DeveloperApiKey createKey(Long userId, String userType, String ownerIdentifier, String name, boolean writeAccess, String permissions, Long appId) {
        // Enforce the 3 key limit only for regular CUSTOMER users. SYSTEM users (admin/managers) get unlimited keys.
        if (!"SYSTEM".equalsIgnoreCase(userType)) {
            long count = repository.countByUserIdAndUserType(userId, userType);
            if (count >= 3) {
                throw new IllegalStateException("Maximum limit of 3 API keys reached");
            }
            if (appId == null) {
                throw new IllegalStateException("App ID is required for Customer keys");
            }
        }

        DeveloperApiKey key = new DeveloperApiKey();
        key.setUserId(userId);
        key.setUserType(userType);
        key.setOwnerIdentifier(ownerIdentifier);
        key.setName(name);
        key.setWriteAccess(writeAccess);
        key.setPermissions(permissions);
        key.setAppId(appId);
        
        // Generate a secure API key
        String prefix = writeAccess ? "DEV-W-" : "DEV-";
        String rawKey = prefix + UUID.randomUUID().toString().replace("-", "").toUpperCase();
        key.setApiKey(rawKey);
        
        return repository.save(key);
    }

    @Transactional
    public void deleteKey(Long keyId, Long userId, String userType) {
        Optional<DeveloperApiKey> keyOpt = repository.findById(keyId);
        if (keyOpt.isPresent()) {
            DeveloperApiKey key = keyOpt.get();
            if (key.getUserId().equals(userId) && key.getUserType().equals(userType)) {
                repository.delete(key);
            } else {
                throw new SecurityException("Unauthorized to delete this API key");
            }
        }
    }

    @Transactional
    public Optional<DeveloperApiKey> validateAndUseKey(String apiKey) {
        Optional<DeveloperApiKey> keyOpt = repository.findByApiKey(apiKey);
        if (keyOpt.isPresent() && keyOpt.get().isActive()) {
            DeveloperApiKey key = keyOpt.get();
            key.setLastUsedAt(LocalDateTime.now());
            return Optional.of(repository.save(key));
        }
        return Optional.empty();
    }
}

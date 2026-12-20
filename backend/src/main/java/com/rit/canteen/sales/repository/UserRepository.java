package com.rit.canteen.sales.repository;

import com.rit.canteen.sales.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByMobileNumber(String mobileNumber);
    boolean existsByMobileNumber(String mobileNumber);
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    
    @Query("SELECT u FROM User u WHERE LOWER(u.name) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR u.mobileNumber LIKE CONCAT('%', :search, '%')")
    org.springframework.data.domain.Page<User> findByNameOrMobileContainingIgnoreCase(String search, org.springframework.data.domain.Pageable pageable);

    @Query("SELECT u FROM User u WHERE (:accountType IS NULL OR :accountType = '' OR LOWER(COALESCE(u.accountType, 'student')) = LOWER(:accountType)) " +
           "AND (:search IS NULL OR :search = '' " +
           "OR LOWER(COALESCE(u.name, '')) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR COALESCE(u.mobileNumber, '') LIKE CONCAT('%', :search, '%') " +
           "OR LOWER(COALESCE(u.collegeId, '')) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(COALESCE(u.email, '')) LIKE LOWER(CONCAT('%', :search, '%')))")
    org.springframework.data.domain.Page<User> findUsersFiltered(
            @org.springframework.data.repository.query.Param("search") String search,
            @org.springframework.data.repository.query.Param("accountType") String accountType,
            org.springframework.data.domain.Pageable pageable);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM User u WHERE u.id = :id")
    Optional<User> findByIdWithLock(@org.springframework.data.repository.query.Param("id") Long id);

    long countByIsSuspended(boolean isSuspended);
}

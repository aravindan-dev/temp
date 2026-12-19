package com.rit.canteen.sales.repository;

import com.rit.canteen.sales.model.GoogleSheetsBackupConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GoogleSheetsBackupConfigRepository extends JpaRepository<GoogleSheetsBackupConfig, Long> {
}

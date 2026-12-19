package com.rit.canteen.sales.repository;

import com.rit.canteen.sales.model.GoogleSheetsMonthlySpreadsheet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GoogleSheetsMonthlySpreadsheetRepository extends JpaRepository<GoogleSheetsMonthlySpreadsheet, String> {
}

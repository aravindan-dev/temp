package com.rit.canteen.sales.model;

import jakarta.persistence.*;

@Entity
@Table(name = "google_sheets_monthly_spreadsheets")
public class GoogleSheetsMonthlySpreadsheet {

    @Id
    @Column(length = 20)
    private String monthYear; // e.g. "2026-08"

    @Column(nullable = false, length = 255)
    private String spreadsheetId;

    public GoogleSheetsMonthlySpreadsheet() {}

    public GoogleSheetsMonthlySpreadsheet(String monthYear, String spreadsheetId) {
        this.monthYear = monthYear;
        this.spreadsheetId = spreadsheetId;
    }

    public String getMonthYear() { return monthYear; }
    public void setMonthYear(String monthYear) { this.monthYear = monthYear; }

    public String getSpreadsheetId() { return spreadsheetId; }
    public void setSpreadsheetId(String spreadsheetId) { this.spreadsheetId = spreadsheetId; }
}

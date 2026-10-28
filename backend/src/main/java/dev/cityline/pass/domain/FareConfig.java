package dev.cityline.pass.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Single-row table holding the fare engine coefficients. Keeping them in the database
 * lets an administrator tune pricing without a redeploy.
 */
@Entity
@Table(name = "fare_config")
@Getter
@Setter
@NoArgsConstructor
public class FareConfig {

    @Id
    private Long id = 1L;

    @Column(nullable = false, precision = 6, scale = 2)
    private BigDecimal ratePerKm = new BigDecimal("2.40");

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal minimumMonthlyFare = new BigDecimal("360.00");

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal processingFee = new BigDecimal("20.00");

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal taxPercent = new BigDecimal("5.00");

    /** Validity in months for the smart-card style "season" options. */
    @Column(nullable = false, length = 60)
    private String allowedDurations = "1,3,6,12";

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();
}

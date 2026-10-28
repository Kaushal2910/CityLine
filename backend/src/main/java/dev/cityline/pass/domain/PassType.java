package dev.cityline.pass.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "pass_types", indexes = {
        @Index(name = "idx_pass_types_code", columnList = "code", unique = true)
})
@Getter
@Setter
@NoArgsConstructor
public class PassType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String code;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(length = 280)
    private String description;

    /** 0.50 = 50% concession on the base fare. */
    @Column(nullable = false, precision = 5, scale = 4)
    private BigDecimal concessionPercent = BigDecimal.ZERO;

    /** Concession passes need a clerk to verify supporting documents. */
    @Column(nullable = false)
    private boolean requiresVerification = false;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false)
    private int displayOrder = 0;
}

package dev.cityline.pass.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "renewal_applications", indexes = {
        @Index(name = "idx_renewals_reference", columnList = "reference", unique = true),
        @Index(name = "idx_renewals_user", columnList = "user_id"),
        @Index(name = "idx_renewals_status", columnList = "status")
})
@Getter
@Setter
@NoArgsConstructor
public class RenewalApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String reference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** The pass being renewed. Null when the passenger is applying for a first pass. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bus_pass_id")
    private BusPass busPass;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pass_type_id", nullable = false)
    private PassType passType;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", nullable = false)
    private Route route;

    @Column(nullable = false)
    private int durationMonths;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal baseFare;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal concessionAmount;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal processingFee;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal taxAmount;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private RenewalStatus status = RenewalStatus.PENDING_REVIEW;

    /** Name of the document the passenger declared, e.g. "College ID (2026-27)". */
    @Column(length = 160)
    private String documentName;

    @Column(length = 24)
    private String contactPhone;

    @Column(length = 400)
    private String passengerNote;

    @Column(length = 400)
    private String decisionRemark;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "decided_by")
    private User decidedBy;

    private Instant decidedAt;

    private Instant paidAt;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }
}

package dev.cityline.pass.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "bus_passes", indexes = {
        @Index(name = "idx_passes_number", columnList = "passNumber", unique = true),
        @Index(name = "idx_passes_holder", columnList = "user_id"),
        @Index(name = "idx_passes_valid_to", columnList = "validTo")
})
@Getter
@Setter
@NoArgsConstructor
public class BusPass {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String passNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pass_type_id", nullable = false)
    private PassType passType;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", nullable = false)
    private Route route;

    @Column(nullable = false)
    private LocalDate validFrom;

    @Column(nullable = false)
    private LocalDate validTo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PassStatus status = PassStatus.ACTIVE;

    /** Opaque token encoded into the pass QR image; verified at the gate. */
    @Column(nullable = false, length = 64)
    private String qrToken;

    @Column(nullable = false, updatable = false)
    private Instant issuedAt = Instant.now();

    public boolean isExpired(LocalDate today) {
        return validTo.isBefore(today);
    }
}

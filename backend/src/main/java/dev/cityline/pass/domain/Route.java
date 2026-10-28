package dev.cityline.pass.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "routes", indexes = {
        @Index(name = "idx_routes_code", columnList = "code", unique = true)
})
@Getter
@Setter
@NoArgsConstructor
public class Route {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 140)
    private String name;

    @Column(nullable = false, length = 100)
    private String origin;

    @Column(nullable = false, length = 100)
    private String destination;

    @Column(nullable = false, precision = 6, scale = 1)
    private BigDecimal distanceKm;

    @Column(nullable = false)
    private int zone = 1;

    @Column(nullable = false)
    private boolean active = true;

    /** Colour token used by the interface for the route line, e.g. "forest", "brass", "clay". */
    @Column(length = 24)
    private String accent = "forest";

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();
}

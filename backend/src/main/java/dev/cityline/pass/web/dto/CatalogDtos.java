package dev.cityline.pass.web.dto;

import dev.cityline.pass.domain.FareConfig;
import dev.cityline.pass.domain.PassType;
import dev.cityline.pass.domain.Route;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record RouteDto(
            Long id,
            String code,
            String name,
            String origin,
            String destination,
            BigDecimal distanceKm,
            int zone,
            boolean active,
            String accent
    ) {
        public static RouteDto from(Route route) {
            return new RouteDto(
                    route.getId(),
                    route.getCode(),
                    route.getName(),
                    route.getOrigin(),
                    route.getDestination(),
                    route.getDistanceKm(),
                    route.getZone(),
                    route.isActive(),
                    route.getAccent()
            );
        }
    }

    public record RouteRequest(
            @NotBlank(message = "Route code is required") @Size(max = 20) String code,
            @NotBlank(message = "Route name is required") @Size(max = 140) String name,
            @NotBlank(message = "Origin is required") String origin,
            @NotBlank(message = "Destination is required") String destination,
            @NotNull(message = "Distance is required")
            @DecimalMin(value = "0.5", message = "Distance must be at least 0.5 km")
            @DecimalMax(value = "120.0", message = "Distance looks too large") BigDecimal distanceKm,
            @Min(value = 1, message = "Zone starts at 1") int zone,
            boolean active,
            String accent
    ) {
    }

    public record PassTypeDto(
            Long id,
            String code,
            String name,
            String description,
            BigDecimal concessionPercent,
            boolean requiresVerification,
            boolean active,
            int displayOrder
    ) {
        public static PassTypeDto from(PassType type) {
            return new PassTypeDto(
                    type.getId(),
                    type.getCode(),
                    type.getName(),
                    type.getDescription(),
                    type.getConcessionPercent(),
                    type.isRequiresVerification(),
                    type.isActive(),
                    type.getDisplayOrder()
            );
        }
    }

    public record PassTypeRequest(
            @NotBlank(message = "Code is required") @Size(max = 30) String code,
            @NotBlank(message = "Name is required") @Size(max = 80) String name,
            @Size(max = 280) String description,
            @NotNull @DecimalMin("0.0") @DecimalMax("0.95") BigDecimal concessionPercent,
            boolean requiresVerification,
            boolean active,
            int displayOrder
    ) {
    }

    public record FareConfigDto(
            BigDecimal ratePerKm,
            BigDecimal minimumMonthlyFare,
            BigDecimal processingFee,
            BigDecimal taxPercent,
            List<Integer> allowedDurations
    ) {
        public static FareConfigDto from(FareConfig config, List<Integer> durations) {
            return new FareConfigDto(
                    config.getRatePerKm(),
                    config.getMinimumMonthlyFare(),
                    config.getProcessingFee(),
                    config.getTaxPercent(),
                    durations
            );
        }
    }

    public record FareConfigRequest(
            @NotNull @DecimalMin("0.10") @DecimalMax("50.00") BigDecimal ratePerKm,
            @NotNull @DecimalMin("0.00") BigDecimal minimumMonthlyFare,
            @NotNull @DecimalMin("0.00") BigDecimal processingFee,
            @NotNull @DecimalMin("0.00") @DecimalMax("28.00") BigDecimal taxPercent
    ) {
    }

    public record FareQuoteRequest(
            @NotNull(message = "Pass type is required") Long passTypeId,
            @NotNull(message = "Route is required") Long routeId,
            @NotNull(message = "Duration is required") @Min(1) Integer durationMonths
    ) {
    }

    public record FareQuoteDto(
            Long passTypeId,
            String passTypeName,
            Long routeId,
            String routeCode,
            String routeName,
            int durationMonths,
            String durationLabel,
            BigDecimal monthlyBase,
            BigDecimal baseFare,
            BigDecimal concessionPercent,
            BigDecimal concessionAmount,
            BigDecimal processingFee,
            BigDecimal taxAmount,
            BigDecimal totalAmount,
            BigDecimal effectiveMonthly,
            String currency
    ) {
    }
}

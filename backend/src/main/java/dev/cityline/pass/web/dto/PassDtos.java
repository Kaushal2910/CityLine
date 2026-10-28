package dev.cityline.pass.web.dto;

import dev.cityline.pass.domain.BusPass;
import dev.cityline.pass.domain.PassStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

public final class PassDtos {

    private PassDtos() {
    }

    public record PassDto(
            Long id,
            String passNumber,
            String holderName,
            String holderInitials,
            CatalogDtos.PassTypeDto passType,
            CatalogDtos.RouteDto route,
            LocalDate validFrom,
            LocalDate validTo,
            PassStatus status,
            long daysRemaining,
            int progressPercent,
            String qrToken,
            Instant issuedAt
    ) {
        public static PassDto from(BusPass pass, LocalDate today) {
            long total = Math.max(1, ChronoUnit.DAYS.between(pass.getValidFrom(), pass.getValidTo()) + 1);
            long remaining = ChronoUnit.DAYS.between(today, pass.getValidTo());
            long elapsed = total - Math.max(0, remaining);
            int progress = (int) Math.min(100, Math.max(0, Math.round(elapsed * 100.0 / total)));
            PassStatus status = pass.getStatus();
            if (status == PassStatus.ACTIVE && remaining < 0) {
                status = PassStatus.EXPIRED;
            } else if (status == PassStatus.ACTIVE && remaining <= 7) {
                status = PassStatus.EXPIRING_SOON;
            }
            return new PassDto(
                    pass.getId(),
                    pass.getPassNumber(),
                    pass.getUser().getFullName(),
                    pass.getUser().initials(),
                    CatalogDtos.PassTypeDto.from(pass.getPassType()),
                    CatalogDtos.RouteDto.from(pass.getRoute()),
                    pass.getValidFrom(),
                    pass.getValidTo(),
                    status,
                    Math.max(remaining, 0),
                    progress,
                    pass.getQrToken(),
                    pass.getIssuedAt()
            );
        }
    }

    public record PassSummaryDto(
            long activePasses,
            long expiringSoon,
            long pendingApplications,
            long completedRenewals,
            java.math.BigDecimal spentThisYear
    ) {
    }
}

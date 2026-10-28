package dev.cityline.pass.web.dto;

import dev.cityline.pass.domain.Notification;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class InsightDtos {

    private InsightDtos() {
    }

    public record NotificationDto(
            Long id,
            String title,
            String message,
            String type,
            boolean read,
            String link,
            Instant createdAt
    ) {
        public static NotificationDto from(Notification n) {
            return new NotificationDto(
                    n.getId(),
                    n.getTitle(),
                    n.getMessage(),
                    n.getType().name(),
                    n.isReadFlag(),
                    n.getLink(),
                    n.getCreatedAt()
            );
        }
    }

    public record NotificationFeed(List<NotificationDto> items, long unread) {
    }

    public record TrendPoint(String label, String month, long renewals, BigDecimal revenue) {
    }

    public record MixSlice(String name, long count, BigDecimal amount) {
    }

    public record RouteLoad(String code, String name, String accent, long passes) {
    }

    public record ClerkStats(
            long pendingReview,
            long approvedToday,
            long declinedToday,
            long completedToday,
            double averageDecisionHours
    ) {
    }

    public record AdminOverview(
            long activePasses,
            long totalPassengers,
            long pendingReview,
            long expiringSoon,
            BigDecimal revenueThisMonth,
            BigDecimal revenueLifetime,
            double approvalRate,
            List<TrendPoint> trend,
            List<MixSlice> passTypeMix,
            List<RouteLoad> routeLoad
    ) {
    }

    public record ActivityItem(
            String reference,
            String holder,
            String passType,
            String status,
            BigDecimal amount,
            Instant at
    ) {
    }
}

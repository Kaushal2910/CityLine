package dev.cityline.pass.service;

import dev.cityline.pass.domain.BusPass;
import dev.cityline.pass.domain.PassStatus;
import dev.cityline.pass.domain.RenewalApplication;
import dev.cityline.pass.domain.RenewalStatus;
import dev.cityline.pass.domain.Role;
import dev.cityline.pass.domain.User;
import dev.cityline.pass.repo.BusPassRepository;
import dev.cityline.pass.repo.PaymentRepository;
import dev.cityline.pass.repo.RenewalApplicationRepository;
import dev.cityline.pass.repo.UserRepository;
import dev.cityline.pass.web.dto.InsightDtos.ActivityItem;
import dev.cityline.pass.web.dto.InsightDtos.AdminOverview;
import dev.cityline.pass.web.dto.InsightDtos.ClerkStats;
import dev.cityline.pass.web.dto.InsightDtos.MixSlice;
import dev.cityline.pass.web.dto.InsightDtos.RouteLoad;
import dev.cityline.pass.web.dto.InsightDtos.TrendPoint;
import dev.cityline.pass.web.dto.PassDtos.PassSummaryDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class InsightService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private final BusPassRepository busPassRepository;
    private final RenewalApplicationRepository renewalRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;

    public InsightService(BusPassRepository busPassRepository,
                          RenewalApplicationRepository renewalRepository,
                          PaymentRepository paymentRepository,
                          UserRepository userRepository) {
        this.busPassRepository = busPassRepository;
        this.renewalRepository = renewalRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PassSummaryDto passengerSummary(User user) {
        LocalDate today = LocalDate.now(ZONE);
        List<BusPass> passes = busPassRepository.findByUserOrderByValidToDesc(user);
        long active = passes.stream()
                .filter(pass -> !pass.getValidTo().isBefore(today))
                .filter(pass -> pass.getStatus() == PassStatus.ACTIVE || pass.getStatus() == PassStatus.EXPIRING_SOON)
                .count();
        long expiring = passes.stream()
                .filter(pass -> !pass.getValidTo().isBefore(today))
                .filter(pass -> pass.getValidTo().isBefore(today.plusDays(8)))
                .count();
        List<RenewalApplication> applications = renewalRepository.findByUserOrderByCreatedAtDesc(user);
        long pending = applications.stream()
                .filter(app -> app.getStatus() == RenewalStatus.PENDING_REVIEW
                        || app.getStatus() == RenewalStatus.APPROVED)
                .count();
        long completed = applications.stream()
                .filter(app -> app.getStatus() == RenewalStatus.COMPLETED)
                .count();
        Instant startOfYear = LocalDate.of(today.getYear(), 1, 1).atStartOfDay(ZONE).toInstant();
        BigDecimal spent = paymentRepository.sumForUserSince(user, startOfYear);

        return new PassSummaryDto(active, expiring, pending, completed,
                spent == null ? BigDecimal.ZERO : spent);
    }

    @Transactional(readOnly = true)
    public ClerkStats clerkStats() {
        LocalDate today = LocalDate.now(ZONE);
        Instant startOfDay = today.atStartOfDay(ZONE).toInstant();
        List<RenewalApplication> decided = renewalRepository.findAll().stream()
                .filter(app -> app.getDecidedAt() != null && app.getDecidedBy() != null)
                .toList();
        long approvedToday = decided.stream()
                .filter(app -> app.getStatus() == RenewalStatus.APPROVED && app.getDecidedAt().isAfter(startOfDay))
                .count();
        long declinedToday = decided.stream()
                .filter(app -> app.getStatus() == RenewalStatus.REJECTED && app.getDecidedAt().isAfter(startOfDay))
                .count();
        long completedToday = renewalRepository.findAll().stream()
                .filter(app -> app.getPaidAt() != null && app.getPaidAt().isAfter(startOfDay))
                .count();
        double averageHours = decided.stream()
                .mapToLong(app -> Duration.between(app.getCreatedAt(), app.getDecidedAt()).toMinutes())
                .average()
                .orElse(0) / 60.0;

        return new ClerkStats(
                renewalRepository.countByStatus(RenewalStatus.PENDING_REVIEW),
                approvedToday,
                declinedToday,
                completedToday,
                Math.round(averageHours * 10) / 10.0
        );
    }

    @Transactional(readOnly = true)
    public AdminOverview adminOverview() {
        LocalDate today = LocalDate.now(ZONE);
        Instant now = Instant.now();
        Instant monthStart = today.withDayOfMonth(1).atStartOfDay(ZONE).toInstant();
        Instant sixMonthsAgo = YearMonth.from(today).minusMonths(5).atDay(1).atStartOfDay(ZONE).toInstant();

        List<PassStatus> liveStatuses = List.of(PassStatus.ACTIVE, PassStatus.EXPIRING_SOON);
        long activePasses = busPassRepository.countByStatusIn(liveStatuses);
        long totalPassengers = userRepository.countByRole(Role.PASSENGER);
        long pending = renewalRepository.countByStatus(RenewalStatus.PENDING_REVIEW);
        long expiringSoon = busPassRepository
                .findByValidToBetweenAndStatusIn(today, today.plusDays(7), liveStatuses)
                .size();

        List<dev.cityline.pass.domain.Payment> payments =
                paymentRepository.findByPaidAtBetween(sixMonthsAgo, now.plusSeconds(60));
        BigDecimal monthRevenue = payments.stream()
                .filter(payment -> payment.getPaidAt().isAfter(monthStart))
                .map(dev.cityline.pass.domain.Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal lifetime = renewalRepository.totalCollected();

        long completed = renewalRepository.countByStatus(RenewalStatus.COMPLETED);
        long rejected = renewalRepository.countByStatus(RenewalStatus.REJECTED);
        double approvalRate = completed + rejected == 0
                ? 0
                : Math.round(completed * 1000.0 / (completed + rejected)) / 10.0;

        Map<YearMonth, List<dev.cityline.pass.domain.Payment>> byMonth = new LinkedHashMap<>();
        for (int i = 5; i >= 0; i--) {
            byMonth.put(YearMonth.from(today).minusMonths(i), new ArrayList<>());
        }
        payments.forEach(payment -> {
            YearMonth key = YearMonth.from(payment.getPaidAt().atZone(ZONE));
            byMonth.computeIfPresent(key, (month, list) -> {
                list.add(payment);
                return list;
            });
        });

        List<TrendPoint> trend = byMonth.entrySet().stream()
                .map(entry -> new TrendPoint(
                        entry.getKey().getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                        entry.getKey().toString(),
                        entry.getValue().size(),
                        entry.getValue().stream()
                                .map(dev.cityline.pass.domain.Payment::getAmount)
                                .reduce(BigDecimal.ZERO, BigDecimal::add)))
                .toList();

        List<MixSlice> mix = renewalRepository.revenueByPassType().stream()
                .map(row -> new MixSlice(
                        (String) row[0],
                        ((Number) row[1]).longValue(),
                        row[2] == null ? BigDecimal.ZERO : new BigDecimal(row[2].toString())))
                .toList();

        List<RouteLoad> routeLoad = busPassRepository.routeLoad(today, liveStatuses).stream()
                .map(row -> new RouteLoad(
                        (String) row[0],
                        (String) row[1],
                        (String) row[2],
                        ((Number) row[3]).longValue()))
                .toList();

        return new AdminOverview(
                activePasses,
                totalPassengers,
                pending,
                expiringSoon,
                money(monthRevenue),
                money(lifetime),
                approvalRate,
                trend,
                mix,
                routeLoad
        );
    }

    @Transactional(readOnly = true)
    public List<ActivityItem> recentActivity() {
        return renewalRepository.findAll().stream()
                .sorted(Comparator.comparing(RenewalApplication::getCreatedAt).reversed())
                .limit(8)
                .map(app -> new ActivityItem(
                        app.getReference(),
                        app.getUser().getFullName(),
                        app.getPassType().getName(),
                        app.getStatus().name(),
                        app.getTotalAmount(),
                        app.getCreatedAt()))
                .toList();
    }

    private static BigDecimal money(BigDecimal value) {
        return (value == null ? BigDecimal.ZERO : value).setScale(2, RoundingMode.HALF_UP);
    }
}

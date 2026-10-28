package dev.cityline.pass.service;

import dev.cityline.pass.domain.FareConfig;
import dev.cityline.pass.domain.PassType;
import dev.cityline.pass.domain.Route;
import dev.cityline.pass.repo.FareConfigRepository;
import dev.cityline.pass.web.dto.CatalogDtos.FareConfigDto;
import dev.cityline.pass.web.dto.CatalogDtos.FareConfigRequest;
import dev.cityline.pass.web.dto.CatalogDtos.FareQuoteDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

/**
 * Deterministic, auditable fare engine. Every quote is computed from the persisted
 * configuration so an administrator can change pricing without a redeploy.
 */
@Service
public class FareService {

    private static final Map<Integer, BigDecimal> TERM_MULTIPLIERS = Map.of(
            1, new BigDecimal("1.00"),
            3, new BigDecimal("2.82"),
            6, new BigDecimal("5.40"),
            12, new BigDecimal("10.20")
    );

    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private final FareConfigRepository fareConfigRepository;

    public FareService(FareConfigRepository fareConfigRepository) {
        this.fareConfigRepository = fareConfigRepository;
    }

    @Transactional
    public FareConfig config() {
        return fareConfigRepository.findById(1L).orElseGet(() -> {
            FareConfig config = new FareConfig();
            return fareConfigRepository.save(config);
        });
    }

    public List<Integer> durations() {
        return Arrays.stream(config().getAllowedDurations().split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .map(Integer::valueOf)
                .sorted()
                .toList();
    }

    public BigDecimal multiplierFor(int months) {
        return TERM_MULTIPLIERS.getOrDefault(months, BigDecimal.valueOf(months));
    }

    public FareQuoteDto quote(PassType passType, Route route, int months) {
        FareConfig config = config();

        BigDecimal rawMonthly = config.getRatePerKm().multiply(route.getDistanceKm());
        BigDecimal monthlyBase = roundToNearestFive(rawMonthly.max(config.getMinimumMonthlyFare()));

        BigDecimal baseFare = money(monthlyBase.multiply(multiplierFor(months)));
        BigDecimal concessionAmount = money(baseFare.multiply(passType.getConcessionPercent()));
        BigDecimal processingFee = money(config.getProcessingFee());
        BigDecimal taxable = baseFare.subtract(concessionAmount).add(processingFee);
        BigDecimal taxAmount = money(taxable.multiply(config.getTaxPercent()).divide(HUNDRED, 6, RoundingMode.HALF_UP));
        BigDecimal total = money(baseFare.subtract(concessionAmount).add(processingFee).add(taxAmount));
        BigDecimal effectiveMonthly = money(total.divide(BigDecimal.valueOf(months), 6, RoundingMode.HALF_UP));

        return new FareQuoteDto(
                passType.getId(),
                passType.getName(),
                route.getId(),
                route.getCode(),
                route.getName(),
                months,
                months == 1 ? "1 month" : months + " months",
                monthlyBase,
                baseFare,
                passType.getConcessionPercent(),
                concessionAmount,
                processingFee,
                taxAmount,
                total,
                effectiveMonthly,
                "INR"
        );
    }

    @Transactional
    public FareConfigDto updateConfig(FareConfigRequest request) {
        FareConfig config = config();
        config.setRatePerKm(request.ratePerKm());
        config.setMinimumMonthlyFare(request.minimumMonthlyFare());
        config.setProcessingFee(request.processingFee());
        config.setTaxPercent(request.taxPercent());
        config.setUpdatedAt(Instant.now());
        fareConfigRepository.save(config);
        return FareConfigDto.from(config, durations());
    }

    private static BigDecimal roundToNearestFive(BigDecimal value) {
        return value.divide(BigDecimal.valueOf(5), 0, RoundingMode.CEILING)
                .multiply(BigDecimal.valueOf(5))
                .setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal money(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}

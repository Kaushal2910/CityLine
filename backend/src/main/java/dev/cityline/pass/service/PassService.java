package dev.cityline.pass.service;

import dev.cityline.pass.common.ApiException;
import dev.cityline.pass.common.Time;
import dev.cityline.pass.domain.BusPass;
import dev.cityline.pass.domain.PassStatus;
import dev.cityline.pass.domain.PassType;
import dev.cityline.pass.domain.Route;
import dev.cityline.pass.domain.User;
import dev.cityline.pass.repo.BusPassRepository;
import dev.cityline.pass.web.dto.PassDtos.PassDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.Year;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;

@Service
public class PassService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final BusPassRepository busPassRepository;

    public PassService(BusPassRepository busPassRepository) {
        this.busPassRepository = busPassRepository;
    }

    @Transactional(readOnly = true)
    public List<PassDto> listFor(User user) {
        LocalDate today = Time.today();
        return busPassRepository.findByUserOrderByValidToDesc(user).stream()
                .sorted(Comparator.comparing(BusPass::getValidTo).reversed())
                .map(pass -> PassDto.from(pass, today))
                .toList();
    }

    @Transactional(readOnly = true)
    public PassDto currentFor(User user) {
        LocalDate today = Time.today();
        return busPassRepository.findByUserOrderByValidToDesc(user).stream()
                .filter(pass -> !pass.getValidTo().isBefore(today))
                .filter(pass -> pass.getStatus() == PassStatus.ACTIVE || pass.getStatus() == PassStatus.EXPIRING_SOON)
                .max(Comparator.comparing(BusPass::getValidTo))
                .map(pass -> PassDto.from(pass, today))
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public PassDto getFor(User user, Long id) {
        BusPass pass = busPassRepository.findByIdAndUser(id, user)
                .orElseThrow(() -> ApiException.notFound("That pass could not be found on your account."));
        return PassDto.from(pass, Time.today());
    }

    /**
     * Issues a new pass term. When renewing before the current term ends the new term
     * starts the day after expiry so the passenger never loses paid days.
     */
    @Transactional
    public BusPass issue(User user, PassType passType, Route route, BusPass previous, int months) {
        LocalDate today = Time.today();
        LocalDate start = today;
        if (previous != null && !previous.getValidTo().isBefore(today)) {
            start = previous.getValidTo().plusDays(1);
        }
        LocalDate end = start.plusMonths(months).minusDays(1);

        BusPass pass = new BusPass();
        pass.setPassNumber(nextPassNumber());
        pass.setUser(user);
        pass.setPassType(passType);
        pass.setRoute(route);
        pass.setValidFrom(start);
        pass.setValidTo(end);
        pass.setStatus(PassStatus.ACTIVE);
        pass.setQrToken(newToken());
        return busPassRepository.save(pass);
    }

    @Transactional(readOnly = true)
    public BusPass findForHolder(User user, Long id) {
        return busPassRepository.findByIdAndUser(id, user)
                .orElseThrow(() -> ApiException.notFound("That pass could not be found on your account."));
    }

    private String nextPassNumber() {
        String year = String.valueOf(Year.now().getValue());
        for (int attempt = 0; attempt < 12; attempt++) {
            long sequence = busPassRepository.count() + 1 + attempt;
            String candidate = "BP-%s-%05d".formatted(year, sequence);
            if (!busPassRepository.existsByPassNumber(candidate)) {
                return candidate;
            }
        }
        return "BP-%s-%s".formatted(year, newToken().substring(0, 8).toUpperCase());
    }

    private static String newToken() {
        byte[] bytes = new byte[16];
        RANDOM.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }
}

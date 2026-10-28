package dev.cityline.pass.repo;

import dev.cityline.pass.domain.BusPass;
import dev.cityline.pass.domain.PassStatus;
import dev.cityline.pass.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BusPassRepository extends JpaRepository<BusPass, Long> {

    List<BusPass> findByUserOrderByValidToDesc(User user);

    Optional<BusPass> findByIdAndUser(Long id, User user);

    Optional<BusPass> findFirstByUserAndStatusInOrderByValidToDesc(User user, List<PassStatus> statuses);

    List<BusPass> findByValidToBetweenAndStatusIn(LocalDate from, LocalDate to, List<PassStatus> statuses);

    long countByStatusIn(List<PassStatus> statuses);

    boolean existsByPassNumber(String passNumber);

    Optional<BusPass> findByQrToken(String qrToken);

    @Query("""
            select p.route.code, p.route.name, p.route.accent, count(p)
            from BusPass p
            where p.validTo >= :today and p.status in :statuses
            group by p.route.code, p.route.name, p.route.accent
            order by count(p) desc
            """)
    List<Object[]> routeLoad(@Param("today") LocalDate today, @Param("statuses") List<PassStatus> statuses);
}

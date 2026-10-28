package dev.cityline.pass.repo;

import dev.cityline.pass.domain.Route;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RouteRepository extends JpaRepository<Route, Long> {

    List<Route> findAllByOrderByCodeAsc();

    List<Route> findByActiveTrueOrderByCodeAsc();

    Optional<Route> findByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCase(String code);
}

package dev.cityline.pass.repo;

import dev.cityline.pass.domain.FareConfig;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FareConfigRepository extends JpaRepository<FareConfig, Long> {
}

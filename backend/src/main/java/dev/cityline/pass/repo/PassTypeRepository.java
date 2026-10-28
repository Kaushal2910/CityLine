package dev.cityline.pass.repo;

import dev.cityline.pass.domain.PassType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PassTypeRepository extends JpaRepository<PassType, Long> {

    List<PassType> findByActiveTrueOrderByDisplayOrderAsc();

    List<PassType> findAllByOrderByDisplayOrderAsc();

    Optional<PassType> findByCodeIgnoreCase(String code);
}

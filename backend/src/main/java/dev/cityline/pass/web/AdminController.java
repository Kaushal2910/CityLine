package dev.cityline.pass.web;

import dev.cityline.pass.domain.User;
import dev.cityline.pass.repo.UserRepository;
import dev.cityline.pass.service.CatalogService;
import dev.cityline.pass.service.FareService;
import dev.cityline.pass.web.dto.AuthDtos.UserDto;
import dev.cityline.pass.web.dto.CatalogDtos.FareConfigDto;
import dev.cityline.pass.web.dto.CatalogDtos.FareConfigRequest;
import dev.cityline.pass.web.dto.CatalogDtos.PassTypeDto;
import dev.cityline.pass.web.dto.CatalogDtos.PassTypeRequest;
import dev.cityline.pass.web.dto.CatalogDtos.RouteDto;
import dev.cityline.pass.web.dto.CatalogDtos.RouteRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final CatalogService catalogService;
    private final FareService fareService;
    private final UserRepository userRepository;

    public AdminController(CatalogService catalogService, FareService fareService, UserRepository userRepository) {
        this.catalogService = catalogService;
        this.fareService = fareService;
        this.userRepository = userRepository;
    }

    @GetMapping("/users")
    public List<UserDto> users() {
        return userRepository.findAllByOrderByCreatedAtDesc().stream().map(UserDto::from).toList();
    }

    @PostMapping("/routes")
    public RouteDto createRoute(@Valid @RequestBody RouteRequest request) {
        return catalogService.createRoute(request);
    }

    @PutMapping("/routes/{id}")
    public RouteDto updateRoute(@PathVariable Long id, @Valid @RequestBody RouteRequest request) {
        return catalogService.updateRoute(id, request);
    }

    @DeleteMapping("/routes/{id}")
    public void retireRoute(@PathVariable Long id) {
        catalogService.deleteRoute(id);
    }

    @PostMapping("/pass-types")
    public PassTypeDto createPassType(@Valid @RequestBody PassTypeRequest request) {
        return catalogService.createPassType(request);
    }

    @PutMapping("/pass-types/{id}")
    public PassTypeDto updatePassType(@PathVariable Long id, @Valid @RequestBody PassTypeRequest request) {
        return catalogService.updatePassType(id, request);
    }

    @PutMapping("/fare-config")
    public FareConfigDto updateFareConfig(@Valid @RequestBody FareConfigRequest request) {
        return fareService.updateConfig(request);
    }
}

package dev.cityline.pass.service;

import dev.cityline.pass.common.ApiException;
import dev.cityline.pass.domain.PassType;
import dev.cityline.pass.domain.Route;
import dev.cityline.pass.repo.PassTypeRepository;
import dev.cityline.pass.repo.RouteRepository;
import dev.cityline.pass.web.dto.CatalogDtos.RouteDto;
import dev.cityline.pass.web.dto.CatalogDtos.RouteRequest;
import dev.cityline.pass.web.dto.CatalogDtos.PassTypeDto;
import dev.cityline.pass.web.dto.CatalogDtos.PassTypeRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class CatalogService {

    private final RouteRepository routeRepository;
    private final PassTypeRepository passTypeRepository;

    public CatalogService(RouteRepository routeRepository, PassTypeRepository passTypeRepository) {
        this.routeRepository = routeRepository;
        this.passTypeRepository = passTypeRepository;
    }

    @Transactional(readOnly = true)
    public List<RouteDto> routes(boolean activeOnly) {
        List<Route> routes = activeOnly
                ? routeRepository.findByActiveTrueOrderByCodeAsc()
                : routeRepository.findAllByOrderByCodeAsc();
        return routes.stream().map(RouteDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<PassTypeDto> passTypes(boolean activeOnly) {
        List<PassType> types = activeOnly
                ? passTypeRepository.findByActiveTrueOrderByDisplayOrderAsc()
                : passTypeRepository.findAllByOrderByDisplayOrderAsc();
        return types.stream().map(PassTypeDto::from).toList();
    }

    @Transactional
    public RouteDto createRoute(RouteRequest request) {
        if (routeRepository.existsByCodeIgnoreCase(request.code())) {
            throw ApiException.conflict("A route with that code already exists.");
        }
        Route route = new Route();
        apply(route, request);
        return RouteDto.from(routeRepository.save(route));
    }

    @Transactional
    public RouteDto updateRoute(Long id, RouteRequest request) {
        Route route = routeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Route not found."));
        routeRepository.findByCodeIgnoreCase(request.code())
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw ApiException.conflict("A route with that code already exists.");
                });
        apply(route, request);
        return RouteDto.from(routeRepository.save(route));
    }

    @Transactional
    public void deleteRoute(Long id) {
        Route route = routeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Route not found."));
        route.setActive(false);
        routeRepository.save(route);
    }

    @Transactional
    public PassTypeDto createPassType(PassTypeRequest request) {
        if (passTypeRepository.findByCodeIgnoreCase(request.code()).isPresent()) {
            throw ApiException.conflict("A pass type with that code already exists.");
        }
        PassType type = new PassType();
        apply(type, request);
        return PassTypeDto.from(passTypeRepository.save(type));
    }

    @Transactional
    public PassTypeDto updatePassType(Long id, PassTypeRequest request) {
        PassType type = passTypeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Pass type not found."));
        passTypeRepository.findByCodeIgnoreCase(request.code())
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw ApiException.conflict("A pass type with that code already exists.");
                });
        apply(type, request);
        return PassTypeDto.from(passTypeRepository.save(type));
    }

    private void apply(Route route, RouteRequest request) {
        route.setCode(request.code().trim().toUpperCase(Locale.ROOT));
        route.setName(request.name().trim());
        route.setOrigin(request.origin().trim());
        route.setDestination(request.destination().trim());
        route.setDistanceKm(request.distanceKm());
        route.setZone(request.zone());
        route.setActive(request.active());
        route.setAccent(request.accent() == null || request.accent().isBlank() ? "forest" : request.accent());
    }

    private void apply(PassType type, PassTypeRequest request) {
        type.setCode(request.code().trim().toUpperCase(Locale.ROOT));
        type.setName(request.name().trim());
        type.setDescription(request.description());
        type.setConcessionPercent(request.concessionPercent());
        type.setRequiresVerification(request.requiresVerification());
        type.setActive(request.active());
        type.setDisplayOrder(request.displayOrder());
    }
}

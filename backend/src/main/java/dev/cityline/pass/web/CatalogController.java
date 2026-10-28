package dev.cityline.pass.web;

import dev.cityline.pass.domain.PassType;
import dev.cityline.pass.domain.Route;
import dev.cityline.pass.common.ApiException;
import dev.cityline.pass.repo.PassTypeRepository;
import dev.cityline.pass.repo.RouteRepository;
import dev.cityline.pass.service.CatalogService;
import dev.cityline.pass.service.FareService;
import dev.cityline.pass.web.dto.CatalogDtos.FareConfigDto;
import dev.cityline.pass.web.dto.CatalogDtos.FareQuoteDto;
import dev.cityline.pass.web.dto.CatalogDtos.FareQuoteRequest;
import dev.cityline.pass.web.dto.CatalogDtos.PassTypeDto;
import dev.cityline.pass.web.dto.CatalogDtos.RouteDto;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/catalog")
public class CatalogController {

    private final CatalogService catalogService;
    private final FareService fareService;
    private final RouteRepository routeRepository;
    private final PassTypeRepository passTypeRepository;

    public CatalogController(CatalogService catalogService,
                             FareService fareService,
                             RouteRepository routeRepository,
                             PassTypeRepository passTypeRepository) {
        this.catalogService = catalogService;
        this.fareService = fareService;
        this.routeRepository = routeRepository;
        this.passTypeRepository = passTypeRepository;
    }

    @GetMapping("/routes")
    public List<RouteDto> routes(@RequestParam(defaultValue = "true") boolean activeOnly) {
        return catalogService.routes(activeOnly);
    }

    @GetMapping("/pass-types")
    public List<PassTypeDto> passTypes(@RequestParam(defaultValue = "true") boolean activeOnly) {
        return catalogService.passTypes(activeOnly);
    }

    @GetMapping("/fare-config")
    public FareConfigDto fareConfig() {
        return FareConfigDto.from(fareService.config(), fareService.durations());
    }

    @PostMapping("/fare-quote")
    public FareQuoteDto quote(@Valid @RequestBody FareQuoteRequest request) {
        PassType passType = passTypeRepository.findById(request.passTypeId())
                .orElseThrow(() -> ApiException.notFound("Pass type not found."));
        Route route = routeRepository.findById(request.routeId())
                .orElseThrow(() -> ApiException.notFound("Route not found."));
        return fareService.quote(passType, route, request.durationMonths());
    }
}

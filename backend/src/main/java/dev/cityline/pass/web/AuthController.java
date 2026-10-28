package dev.cityline.pass.web;

import dev.cityline.pass.domain.User;
import dev.cityline.pass.service.AuthService;
import dev.cityline.pass.web.dto.AuthDtos.AuthResponse;
import dev.cityline.pass.web.dto.AuthDtos.LoginRequest;
import dev.cityline.pass.web.dto.AuthDtos.RegisterRequest;
import dev.cityline.pass.web.dto.AuthDtos.UserDto;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal User user) {
        return authService.me(user);
    }

    @PatchMapping("/me")
    public UserDto update(@AuthenticationPrincipal User user, @RequestBody Map<String, String> payload) {
        return authService.updateProfile(user, payload.get("fullName"), payload.get("phone"), payload.get("address"));
    }
}

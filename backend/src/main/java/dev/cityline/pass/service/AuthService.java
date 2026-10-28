package dev.cityline.pass.service;

import dev.cityline.pass.common.ApiException;
import dev.cityline.pass.config.JwtService;
import dev.cityline.pass.domain.Role;
import dev.cityline.pass.domain.User;
import dev.cityline.pass.repo.UserRepository;
import dev.cityline.pass.web.dto.AuthDtos.AuthResponse;
import dev.cityline.pass.web.dto.AuthDtos.LoginRequest;
import dev.cityline.pass.web.dto.AuthDtos.RegisterRequest;
import dev.cityline.pass.web.dto.AuthDtos.UserDto;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> ApiException.unauthorized("We could not find an account with those details."));
        if (!user.isActive()) {
            throw ApiException.forbidden("This account has been deactivated. Contact the pass office.");
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("That password does not match our records.");
        }
        return new AuthResponse(jwtService.issue(user), jwtService.expiresInSeconds(), UserDto.from(user));
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account already uses this email address.");
        }
        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone());
        user.setRole(Role.PASSENGER);
        userRepository.save(user);
        return new AuthResponse(jwtService.issue(user), jwtService.expiresInSeconds(), UserDto.from(user));
    }

    @Transactional(readOnly = true)
    public UserDto me(User user) {
        return UserDto.from(user);
    }

    @Transactional
    public UserDto updateProfile(User user, String fullName, String phone, String address) {
        User managed = userRepository.findById(user.getId())
                .orElseThrow(() -> ApiException.notFound("Account not found."));
        if (fullName != null && !fullName.isBlank()) {
            managed.setFullName(fullName.trim());
        }
        managed.setPhone(phone);
        managed.setAddress(address);
        userRepository.save(managed);
        return UserDto.from(managed);
    }
}

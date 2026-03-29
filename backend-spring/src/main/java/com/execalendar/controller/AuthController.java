package com.execalendar.controller;

import com.execalendar.model.AppUser;
import com.execalendar.repository.AppUserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Auth", description = "Authentication and user info")
public class AuthController {

    private final AppUserRepository appUserRepository;

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user info")
    public ResponseEntity<Map<String, Object>> getCurrentUser(@AuthenticationPrincipal String email) {
        return appUserRepository.findByEmail(email)
            .map(user -> ResponseEntity.ok(Map.<String, Object>of(
                "id",         user.getId(),
                "email",      user.getEmail(),
                "name",       user.getName() != null ? user.getName() : "",
                "pictureUrl", user.getPictureUrl() != null ? user.getPictureUrl() : "",
                "role",       user.getRole().name()
            )))
            .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/logout")
    @Operation(summary = "Clear auth cookie and logout")
    public ResponseEntity<Map<String, String>> logout(
            jakarta.servlet.http.HttpServletResponse response) {
        jakarta.servlet.http.Cookie cookie = new jakarta.servlet.http.Cookie("auth_token", "");
        cookie.setMaxAge(0);
        cookie.setPath("/");
        response.addCookie(cookie);
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

    @GetMapping("/google")
    @Operation(summary = "Initiate Google OAuth2 login — redirect to Google")
    public ResponseEntity<Map<String, String>> googleLogin() {
        return ResponseEntity.ok(Map.of(
            "loginUrl", "/oauth2/authorization/google"
        ));
    }
}

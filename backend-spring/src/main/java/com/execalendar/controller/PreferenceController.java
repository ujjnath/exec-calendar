package com.execalendar.controller;

import com.execalendar.model.Executive;
import com.execalendar.model.UserPreference;
import com.execalendar.repository.AppUserRepository;
import com.execalendar.repository.ExecutiveRepository;
import com.execalendar.repository.UserPreferenceRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/preferences")
@RequiredArgsConstructor
@Tag(name = "Preferences", description = "Per-user dashboard visibility preferences")
public class PreferenceController {

    private final UserPreferenceRepository preferenceRepository;
    private final AppUserRepository appUserRepository;
    private final ExecutiveRepository executiveRepository;

    @GetMapping
    @Operation(summary = "Get current user's executive visibility preferences")
    public ResponseEntity<List<Map<String, Object>>> getPreferences(
            @AuthenticationPrincipal String email) {

        return appUserRepository.findByEmail(email)
            .map(user -> {
                List<Map<String, Object>> prefs = preferenceRepository
                    .findAllByUserId(user.getId())
                    .stream()
                    .map(p -> Map.<String, Object>of(
                        "executiveId", p.getExecutive().getId(),
                        "isVisible",  p.getIsVisible()
                    ))
                    .toList();
                return ResponseEntity.ok(prefs);
            })
            .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/executive/{executiveId}")
    @Operation(summary = "Toggle visibility of an executive on the dashboard")
    public ResponseEntity<Map<String, Object>> setVisibility(
            @PathVariable Long executiveId,
            @RequestBody Map<String, Boolean> body,
            @AuthenticationPrincipal String email) {

        boolean isVisible = Boolean.TRUE.equals(body.get("isVisible"));

        return appUserRepository.findByEmail(email)
            .map(user -> {
                Executive exec = executiveRepository.findById(executiveId)
                    .orElseThrow(() -> new RuntimeException("Executive not found"));

                UserPreference pref = preferenceRepository
                    .findByUserIdAndExecutiveId(user.getId(), executiveId)
                    .orElseGet(() -> UserPreference.builder()
                        .user(user)
                        .executive(exec)
                        .build());

                pref.setIsVisible(isVisible);
                preferenceRepository.save(pref);

                return ResponseEntity.ok(Map.<String, Object>of(
                    "executiveId", executiveId,
                    "isVisible",  isVisible
                ));
            })
            .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/bulk")
    @Operation(summary = "Bulk update all executive visibility preferences")
    public ResponseEntity<Map<String, String>> bulkUpdate(
            @RequestBody List<Map<String, Object>> updates,
            @AuthenticationPrincipal String email) {

        appUserRepository.findByEmail(email).ifPresent(user ->
            updates.forEach(update -> {
                Long execId     = Long.valueOf(update.get("executiveId").toString());
                boolean visible = Boolean.TRUE.equals(update.get("isVisible"));
                executiveRepository.findById(execId).ifPresent(exec -> {
                    UserPreference pref = preferenceRepository
                        .findByUserIdAndExecutiveId(user.getId(), execId)
                        .orElseGet(() -> UserPreference.builder()
                            .user(user).executive(exec).build());
                    pref.setIsVisible(visible);
                    preferenceRepository.save(pref);
                });
            })
        );
        return ResponseEntity.ok(Map.of("message", "Preferences saved"));
    }
}

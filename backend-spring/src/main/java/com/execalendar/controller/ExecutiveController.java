package com.execalendar.controller;

import com.execalendar.model.Executive;
import com.execalendar.service.ExecutiveService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/executives")
@RequiredArgsConstructor
@Tag(name = "Executives", description = "Executive registry management")
public class ExecutiveController {

    private final ExecutiveService executiveService;

    @GetMapping
    @Operation(summary = "List all active executives")
    public ResponseEntity<List<Executive>> getAll() {
        return ResponseEntity.ok(executiveService.getAllActive());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get executive by ID")
    public ResponseEntity<Executive> getById(@PathVariable Long id) {
        return ResponseEntity.ok(executiveService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Add a new executive by email")
    public ResponseEntity<Executive> addExecutive(@Valid @RequestBody AddExecutiveRequest req) {
        Executive exec = executiveService.addExecutive(
            req.getEmail(), req.getName(), req.getTitle(), req.getDepartment()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(exec);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Update executive details")
    public ResponseEntity<Executive> updateExecutive(@PathVariable Long id,
                                                      @RequestBody UpdateExecutiveRequest req) {
        return ResponseEntity.ok(
            executiveService.updateExecutive(id, req.getName(), req.getTitle(), req.getDepartment())
        );
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Deactivate (soft-delete) an executive")
    public ResponseEntity<Map<String, String>> deactivate(@PathVariable Long id) {
        executiveService.deactivateExecutive(id);
        return ResponseEntity.ok(Map.of("message", "Executive deactivated"));
    }

    @PostMapping("/reorder")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Reorder executives by providing ordered list of IDs")
    public ResponseEntity<List<Executive>> reorder(@RequestBody List<Long> orderedIds) {
        return ResponseEntity.ok(executiveService.reorder(orderedIds));
    }

    // ── Request DTOs ──────────────────────────────────────────────────

    @Data
    public static class AddExecutiveRequest {
        @NotBlank @Email
        private String email;
        private String name;
        private String title;
        private String department;
    }

    @Data
    public static class UpdateExecutiveRequest {
        private String name;
        private String title;
        private String department;
    }
}

package com.execalendar.controller;

import com.execalendar.model.EmailSubscription;
import com.execalendar.model.EmailSubscription.Periodicity;
import com.execalendar.service.EmailDigestService;
import com.execalendar.service.SubscriptionService;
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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/subscriptions")
@RequiredArgsConstructor
@Tag(name = "Subscriptions", description = "Email digest subscription management")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;
    private final EmailDigestService emailDigestService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "List all email subscriptions")
    public ResponseEntity<List<EmailSubscription>> getAll() {
        return ResponseEntity.ok(subscriptionService.getAll());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Add a new email subscription")
    public ResponseEntity<EmailSubscription> addSubscription(
            @Valid @RequestBody SubscribeRequest req,
            @AuthenticationPrincipal String adminEmail) {
        EmailSubscription sub = subscriptionService.addSubscription(
            req.getEmail(), req.getName(),
            req.getPeriodicity() != null ? req.getPeriodicity() : Periodicity.DAILY,
            adminEmail
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(sub);
    }

    @PatchMapping("/{id}/periodicity")
    @Operation(summary = "Update subscription periodicity (DAILY / WEEKLY / NONE to unsubscribe)")
    public ResponseEntity<EmailSubscription> updatePeriodicity(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        Periodicity p = Periodicity.valueOf(body.get("periodicity").toUpperCase());
        return ResponseEntity.ok(subscriptionService.updatePeriodicity(id, p));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Delete a subscription record")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        subscriptionService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Subscription removed"));
    }

    @PostMapping("/{id}/unsubscribe")
    @Operation(summary = "Self-unsubscribe (set periodicity to NONE)")
    public ResponseEntity<Map<String, String>> unsubscribe(@PathVariable Long id) {
        subscriptionService.unsubscribe(id);
        return ResponseEntity.ok(Map.of("message", "Successfully unsubscribed"));
    }

    // ── One-click unsubscribe link (in email footer) — no auth required
    @GetMapping("/api/email/unsubscribe/{token}")
    @Operation(summary = "One-click unsubscribe via token link in email")
    public ResponseEntity<String> unsubscribeByToken(@PathVariable String token) {
        String email = subscriptionService.unsubscribeByToken(token);
        if (email != null) {
            return ResponseEntity.ok("You have been unsubscribed (" + email + ").");
        }
        return ResponseEntity.badRequest().body("Invalid or expired unsubscribe link.");
    }

    @PostMapping("/digest/send-now")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Manually trigger digest send to all active subscribers")
    public ResponseEntity<Map<String, String>> sendNow() {
        emailDigestService.sendDailyDigest();
        return ResponseEntity.ok(Map.of("message", "Digest queued for active subscribers"));
    }

    // ── Request DTO ──────────────────────────────────────────────────

    @Data
    public static class SubscribeRequest {
        @NotBlank @Email
        private String email;
        private String name;
        private Periodicity periodicity;
    }
}

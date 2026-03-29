package com.execalendar.controller;

import com.execalendar.model.CalendarEvent;
import com.execalendar.model.UserPreference;
import com.execalendar.repository.AppUserRepository;
import com.execalendar.repository.UserPreferenceRepository;
import com.execalendar.service.CalendarSyncService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/calendar")
@RequiredArgsConstructor
@Tag(name = "Calendar", description = "Calendar events and sync")
public class CalendarController {

    private final CalendarSyncService calendarSyncService;
    private final AppUserRepository appUserRepository;
    private final UserPreferenceRepository preferenceRepository;

    @GetMapping("/events")
    @Operation(summary = "Get all events in a date range, filtered by user's visibility preferences")
    public ResponseEntity<List<CalendarEvent>> getEvents(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end,
            @AuthenticationPrincipal String email) {

        // Get this user's visible executive IDs
        List<Long> visibleIds = appUserRepository.findByEmail(email)
            .map(user -> preferenceRepository.findVisibleExecutiveIdsByUserId(user.getId()))
            .orElse(List.of());

        List<CalendarEvent> events = visibleIds.isEmpty()
            ? calendarSyncService.getEventsInRange(start, end)
            : calendarSyncService.getFilteredEvents(visibleIds, start, end);

        return ResponseEntity.ok(events);
    }

    @GetMapping("/events/{executiveId}")
    @Operation(summary = "Get all future events for a specific executive")
    public ResponseEntity<List<CalendarEvent>> getByExecutive(
            @PathVariable Long executiveId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from) {
        return ResponseEntity.ok(calendarSyncService.getEventsByExecutive(executiveId, from));
    }

    @PostMapping("/sync")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Manually trigger full calendar sync via Python agent")
    public ResponseEntity<Map<String, String>> triggerSync() {
        calendarSyncService.syncAll();
        return ResponseEntity.ok(Map.of("message", "Calendar sync triggered for all executives"));
    }

    @PostMapping("/sync/{executiveId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Manually trigger sync for a specific executive")
    public ResponseEntity<Map<String, String>> triggerSyncForExecutive(@PathVariable Long executiveId) {
        calendarSyncService.syncExecutive(executiveId);
        return ResponseEntity.ok(Map.of("message", "Sync triggered for executive " + executiveId));
    }

    @PutMapping("/sync/timestamp")
    @Operation(summary = "Update last synced timestamp — called by Python agent after sync")
    public ResponseEntity<Void> updateSyncTimestamp(@RequestBody Map<String, String> body) {
        calendarSyncService.updateSyncTimestamp(body.get("email"));
        return ResponseEntity.ok().build();
    }
}

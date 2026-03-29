package com.execalendar.service;

import com.execalendar.model.CalendarEvent;
import com.execalendar.model.Executive;
import com.execalendar.repository.CalendarEventRepository;
import com.execalendar.repository.ExecutiveRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class CalendarSyncService {

    private final CalendarEventRepository calendarEventRepository;
    private final ExecutiveRepository executiveRepository;

    @Value("${app.calendar.python-agent-url}")
    private String pythonAgentUrl;

    /**
     * Trigger a full sync of all active executives via the Python agent.
     */
    public void syncAll() {
        List<Executive> executives = executiveRepository.findAllByIsActiveTrueOrderByDisplayOrderAsc();
        log.info("Starting full calendar sync for {} executives", executives.size());

        WebClient client = WebClient.create(pythonAgentUrl);
        try {
            client.post()
                .uri("/calendar/sync/all")
                .retrieve()
                .bodyToMono(Map.class)
                .subscribe(
                    result -> log.info("Full sync triggered via Python agent: {}", result),
                    error  -> log.error("Failed to trigger full sync: {}", error.getMessage())
                );
        } catch (Exception e) {
            log.error("Calendar sync trigger failed: {}", e.getMessage());
        }
    }

    /**
     * Trigger sync for a specific executive via the Python agent.
     */
    public void syncExecutive(Long executiveId) {
        Executive exec = executiveRepository.findById(executiveId)
            .orElseThrow(() -> new RuntimeException("Executive not found: " + executiveId));

        WebClient client = WebClient.create(pythonAgentUrl);
        try {
            client.post()
                .uri("/calendar/sync/executive/" + exec.getEmail())
                .retrieve()
                .bodyToMono(Map.class)
                .subscribe(
                    result -> log.info("Sync triggered for {}: {}", exec.getEmail(), result),
                    error  -> log.error("Sync failed for {}: {}", exec.getEmail(), error.getMessage())
                );
        } catch (Exception e) {
            log.error("Executive sync trigger failed: {}", e.getMessage());
        }
    }

    /**
     * Update last synced timestamp for an executive (called by Python agent after sync).
     */
    @Transactional
    public void updateSyncTimestamp(String email) {
        executiveRepository.findByEmail(email).ifPresent(exec -> {
            exec.setLastSyncedAt(LocalDateTime.now());
            executiveRepository.save(exec);
        });
    }

    /**
     * Get all events for the calendar dashboard.
     */
    @Transactional(readOnly = true)
    public List<CalendarEvent> getEventsInRange(LocalDate startDate, LocalDate endDate) {
        return calendarEventRepository.findAllInRange(startDate, endDate);
    }

    /**
     * Get events for a specific executive.
     */
    @Transactional(readOnly = true)
    public List<CalendarEvent> getEventsByExecutive(Long executiveId, LocalDate from) {
        return calendarEventRepository.findFutureByExecutiveId(executiveId,
                from != null ? from : LocalDate.now());
    }

    /**
     * Get events filtered to only visible executives for a user.
     */
    @Transactional(readOnly = true)
    public List<CalendarEvent> getFilteredEvents(List<Long> visibleExecutiveIds,
                                                  LocalDate startDate,
                                                  LocalDate endDate) {
        if (visibleExecutiveIds == null || visibleExecutiveIds.isEmpty()) {
            return getEventsInRange(startDate, endDate);
        }
        return calendarEventRepository.findByExecutiveIdsAndDateRange(
                visibleExecutiveIds, startDate, endDate);
    }

    /**
     * Fetch events for the email digest (next N weeks).
     */
    @Transactional(readOnly = true)
    public List<CalendarEvent> getDigestEvents(LocalDate from, LocalDate to) {
        return calendarEventRepository.findForDigest(from, to);
    }
}

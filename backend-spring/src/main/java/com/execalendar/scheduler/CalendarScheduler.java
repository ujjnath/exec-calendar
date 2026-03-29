package com.execalendar.scheduler;

import com.execalendar.service.CalendarSyncService;
import com.execalendar.service.EmailDigestService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class CalendarScheduler {

    private final CalendarSyncService calendarSyncService;
    private final EmailDigestService emailDigestService;

    /**
     * Sync all executive calendars every 30 minutes.
     * Triggers the Python FastAPI sync agent.
     */
    @Scheduled(fixedDelayString = "${app.calendar.sync-interval-minutes:30}000",
               initialDelayString = "60000")  // Wait 1 min on startup
    public void syncCalendars() {
        log.info("⏰ Scheduled: Triggering calendar sync for all executives");
        calendarSyncService.syncAll();
    }

    /**
     * Send daily digest at 7:00 AM, Monday through Friday.
     * Sends to all active DAILY subscribers.
     */
    @Scheduled(cron = "${app.mail.digest-cron:0 0 7 * * MON-FRI}")
    public void sendDailyDigest() {
        log.info("📧 Scheduled: Sending daily email digest");
        emailDigestService.sendDailyDigest();
    }

    /**
     * Send weekly digest every Monday at 7:00 AM.
     * Sends to all active WEEKLY subscribers.
     */
    @Scheduled(cron = "0 0 7 * * MON")
    public void sendWeeklyDigest() {
        log.info("📧 Scheduled: Sending weekly email digest");
        emailDigestService.sendWeeklyDigest();
    }
}

package com.execalendar.service;

import com.execalendar.model.CalendarEvent;
import com.execalendar.model.EmailSubscription;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailDigestService {

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;
    private final CalendarSyncService calendarSyncService;
    private final SubscriptionService subscriptionService;

    @Value("${app.mail.from}")
    private String mailFrom;

    @Value("${app.mail.from-name}")
    private String mailFromName;

    @Value("${app.base-url}")
    private String appBaseUrl;

    private static final int WEEKS_AHEAD = 8;
    private static final DateTimeFormatter WEEK_FMT = DateTimeFormatter.ofPattern("MMM d");
    private static final DateTimeFormatter DATE_FMT  = DateTimeFormatter.ofPattern("MMM d, yyyy");

    /**
     * Send digest to all active DAILY subscribers.
     */
    public void sendDailyDigest() {
        List<EmailSubscription> subscribers = subscriptionService.getActiveDailySubscribers();
        if (subscribers.isEmpty()) {
            log.info("No active daily subscribers — skipping digest");
            return;
        }

        LocalDate today = LocalDate.now();
        LocalDate from  = today.with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY));
        LocalDate to    = from.plusWeeks(WEEKS_AHEAD).minusDays(1);

        List<CalendarEvent> events = calendarSyncService.getDigestEvents(from, to);
        List<WeekData> weeks = buildWeekData(from, to, events);

        subscribers.forEach(sub -> sendTo(sub, weeks, from, to, "Daily"));
    }

    /**
     * Send digest to all active WEEKLY subscribers (Mondays).
     */
    public void sendWeeklyDigest() {
        List<EmailSubscription> subscribers = subscriptionService.getActiveWeeklySubscribers();
        if (subscribers.isEmpty()) return;

        LocalDate from = LocalDate.now().with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY));
        LocalDate to   = from.plusWeeks(WEEKS_AHEAD).minusDays(1);

        List<CalendarEvent> events = calendarSyncService.getDigestEvents(from, to);
        List<WeekData> weeks = buildWeekData(from, to, events);

        subscribers.forEach(sub -> sendTo(sub, weeks, from, to, "Weekly"));
    }

    private void sendTo(EmailSubscription sub, List<WeekData> weeks,
                        LocalDate from, LocalDate to, String type) {
        try {
            Context ctx = new Context();
            ctx.setVariable("weeks", weeks);
            ctx.setVariable("fromDate", from.format(DATE_FMT));
            ctx.setVariable("toDate", to.format(DATE_FMT));
            ctx.setVariable("digestType", type);
            ctx.setVariable("unsubscribeUrl",
                appBaseUrl + "/api/email/unsubscribe/" + sub.getUnsubscribeToken());
            ctx.setVariable("appUrl", appBaseUrl);
            ctx.setVariable("recipientName", sub.getName() != null ? sub.getName() : sub.getEmail());

            String html    = templateEngine.process("email-digest", ctx);
            String subject = type + " Executive Calendar Digest — " +
                             from.format(WEEK_FMT) + " – " + to.format(WEEK_FMT);

            MimeMessage msg = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            helper.setFrom(mailFrom, mailFromName);
            helper.setTo(sub.getEmail());
            helper.setSubject(subject);
            helper.setText(html, true);

            mailSender.send(msg);
            log.info("Digest sent to {}", sub.getEmail());
        } catch (Exception e) {
            log.error("Failed to send digest to {}: {}", sub.getEmail(), e.getMessage());
        }
    }

    // ── Build week-by-week data structure for template ──────────────────────

    private List<WeekData> buildWeekData(LocalDate from, LocalDate to, List<CalendarEvent> events) {
        List<WeekData> weeks = new ArrayList<>();
        LocalDate weekStart = from;

        while (!weekStart.isAfter(to)) {
            final LocalDate currentWeekStart = weekStart;
            final LocalDate weekEnd = currentWeekStart.plusDays(6);
            String label = currentWeekStart.format(WEEK_FMT) + " – " + weekEnd.format(WEEK_FMT);

            // Group events in this week by executive name
            Map<String, List<DayStatus>> execDays = new LinkedHashMap<>();
            List<CalendarEvent> weekEvents = events.stream()
                .filter(e -> !e.getEndDate().isBefore(currentWeekStart) &&
                             !e.getStartDate().isAfter(weekEnd))
                .collect(Collectors.toList());

            // Collect all unique executive names in display order
            weekEvents.stream()
                .map(e -> e.getExecutive().getName())
                .distinct()
                .forEach(name -> execDays.put(name, new ArrayList<>()));

            // Build day-level status for Mon–Sun
            for (String execName : execDays.keySet()) {
                for (int d = 0; d < 7; d++) {
                    LocalDate day = currentWeekStart.plusDays(d);
                    Optional<CalendarEvent> match = weekEvents.stream()
                        .filter(e -> e.getExecutive().getName().equals(execName)
                            && !e.getStartDate().isAfter(day)
                            && !e.getEndDate().isBefore(day))
                        .findFirst();

                    DayStatus ds = new DayStatus();
                    ds.day = day.format(DateTimeFormatter.ofPattern("EEE"));
                    if (match.isPresent()) {
                        ds.type  = match.get().getEventType().name();
                        ds.label = typeLabel(match.get().getEventType());
                        ds.color = typeColor(match.get().getEventType());
                    } else {
                        ds.type  = "AVAILABLE";
                        ds.label = "✓";
                        ds.color = "#22c55e";
                    }
                    execDays.get(execName).add(ds);
                }
            }

            weeks.add(new WeekData(label, execDays));
            weekStart = weekStart.plusWeeks(1);
        }
        return weeks;
    }

    private String typeLabel(CalendarEvent.EventType type) {
        return switch (type) {
            case PTO     -> "PTO";
            case OOO     -> "OOO";
            case TRAVEL  -> "✈ Travel";
            case HOLIDAY -> "Holiday";
            default      -> "Away";
        };
    }

    private String typeColor(CalendarEvent.EventType type) {
        return switch (type) {
            case PTO     -> "#EF6D22";
            case OOO     -> "#BF571B";
            case TRAVEL  -> "#0377B3";
            case HOLIDAY -> "#CDDC39";
            default      -> "#3B3F4B";
        };
    }

    // ── Inner DTOs ──────────────────────────────────────────────────────────

    public static class WeekData {
        public String label;
        public Map<String, List<DayStatus>> executiveDays;

        public WeekData(String label, Map<String, List<DayStatus>> executiveDays) {
            this.label = label;
            this.executiveDays = executiveDays;
        }
    }

    public static class DayStatus {
        public String day;
        public String type;
        public String label;
        public String color;
    }
}

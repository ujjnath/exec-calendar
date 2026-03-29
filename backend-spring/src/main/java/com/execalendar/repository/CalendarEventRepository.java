package com.execalendar.repository;

import com.execalendar.model.CalendarEvent;
import com.execalendar.model.CalendarEvent.EventType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface CalendarEventRepository extends JpaRepository<CalendarEvent, Long> {

    Optional<CalendarEvent> findByGoogleEventId(String googleEventId);

    List<CalendarEvent> findAllByExecutiveIdOrderByStartDateAsc(Long executiveId);

    // All events for all active executives in a date range
    @Query("""
        SELECT e FROM CalendarEvent e
        JOIN FETCH e.executive ex
        WHERE ex.isActive = true
          AND e.startDate <= :endDate
          AND e.endDate   >= :startDate
        ORDER BY e.startDate ASC, ex.displayOrder ASC
    """)
    List<CalendarEvent> findAllInRange(
            @Param("startDate") LocalDate startDate,
            @Param("endDate")   LocalDate endDate);

    // Events for a specific set of executive IDs in a date range
    @Query("""
        SELECT e FROM CalendarEvent e
        JOIN FETCH e.executive ex
        WHERE ex.id IN :executiveIds
          AND e.startDate <= :endDate
          AND e.endDate   >= :startDate
        ORDER BY e.startDate ASC
    """)
    List<CalendarEvent> findByExecutiveIdsAndDateRange(
            @Param("executiveIds") List<Long> executiveIds,
            @Param("startDate")    LocalDate startDate,
            @Param("endDate")      LocalDate endDate);

    // For digest email — all events in next N weeks
    @Query("""
        SELECT e FROM CalendarEvent e
        JOIN FETCH e.executive ex
        WHERE ex.isActive = true
          AND e.startDate >= :from
          AND e.startDate <= :to
        ORDER BY ex.displayOrder ASC, e.startDate ASC
    """)
    List<CalendarEvent> findForDigest(
            @Param("from") LocalDate from,
            @Param("to")   LocalDate to);

    void deleteByGoogleEventId(String googleEventId);

    @Query("SELECT e FROM CalendarEvent e WHERE e.executive.id = :execId AND e.startDate >= :from")
    List<CalendarEvent> findFutureByExecutiveId(
            @Param("execId") Long execId,
            @Param("from")   LocalDate from);
}

package com.execalendar.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "email_subscriptions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmailSubscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String email;

    private String name;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Periodicity periodicity = Periodicity.DAILY;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "unsubscribe_token", unique = true, nullable = false)
    private String unsubscribeToken;

    @Column(name = "last_sent_at")
    private LocalDateTime lastSentAt;

    @Column(name = "added_by")
    private String addedBy;

    @Column(name = "created_at", updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum Periodicity {
        DAILY, WEEKLY, NONE
    }
}

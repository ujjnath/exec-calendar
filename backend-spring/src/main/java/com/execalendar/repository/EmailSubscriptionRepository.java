package com.execalendar.repository;

import com.execalendar.model.EmailSubscription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EmailSubscriptionRepository extends JpaRepository<EmailSubscription, Long> {
    Optional<EmailSubscription> findByEmail(String email);
    Optional<EmailSubscription> findByUnsubscribeToken(String token);
    List<EmailSubscription> findAllByIsActiveTrueAndPeriodicityNot(EmailSubscription.Periodicity periodicity);
    List<EmailSubscription> findAllByPeriodicity(EmailSubscription.Periodicity periodicity);
    boolean existsByEmail(String email);
}

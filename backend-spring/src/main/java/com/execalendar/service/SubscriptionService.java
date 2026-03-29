package com.execalendar.service;

import com.execalendar.model.EmailSubscription;
import com.execalendar.model.EmailSubscription.Periodicity;
import com.execalendar.repository.EmailSubscriptionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class SubscriptionService {

    private final EmailSubscriptionRepository subscriptionRepository;

    public List<EmailSubscription> getAll() {
        return subscriptionRepository.findAll();
    }

    @Transactional
    public EmailSubscription addSubscription(String email, String name,
                                              Periodicity periodicity, String addedBy) {
        if (subscriptionRepository.existsByEmail(email)) {
            // Reactivate if previously unsubscribed
            EmailSubscription existing = subscriptionRepository.findByEmail(email).get();
            existing.setIsActive(true);
            existing.setPeriodicity(periodicity != null ? periodicity : Periodicity.DAILY);
            existing.setName(name);
            return subscriptionRepository.save(existing);
        }

        EmailSubscription sub = EmailSubscription.builder()
            .email(email)
            .name(name)
            .periodicity(periodicity != null ? periodicity : Periodicity.DAILY)
            .isActive(true)
            .unsubscribeToken(UUID.randomUUID().toString())
            .addedBy(addedBy)
            .build();

        EmailSubscription saved = subscriptionRepository.save(sub);
        log.info("Added email subscription: {} ({})", email, periodicity);
        return saved;
    }

    @Transactional
    public EmailSubscription updatePeriodicity(Long id, Periodicity periodicity) {
        EmailSubscription sub = subscriptionRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Subscription not found: " + id));
        sub.setPeriodicity(periodicity);
        if (periodicity == Periodicity.NONE) {
            sub.setIsActive(false);
        } else {
            sub.setIsActive(true);
        }
        return subscriptionRepository.save(sub);
    }

    @Transactional
    public void unsubscribe(Long id) {
        subscriptionRepository.findById(id).ifPresent(sub -> {
            sub.setIsActive(false);
            sub.setPeriodicity(Periodicity.NONE);
            subscriptionRepository.save(sub);
            log.info("Unsubscribed: {}", sub.getEmail());
        });
    }

    @Transactional
    public String unsubscribeByToken(String token) {
        return subscriptionRepository.findByUnsubscribeToken(token)
            .map(sub -> {
                sub.setIsActive(false);
                sub.setPeriodicity(Periodicity.NONE);
                subscriptionRepository.save(sub);
                log.info("Unsubscribed via token: {}", sub.getEmail());
                return sub.getEmail();
            })
            .orElse(null);
    }

    @Transactional
    public void delete(Long id) {
        subscriptionRepository.deleteById(id);
    }

    public List<EmailSubscription> getActiveDailySubscribers() {
        return subscriptionRepository.findAllByIsActiveTrueAndPeriodicityNot(Periodicity.NONE)
            .stream()
            .filter(s -> s.getPeriodicity() == Periodicity.DAILY)
            .toList();
    }

    public List<EmailSubscription> getActiveWeeklySubscribers() {
        return subscriptionRepository.findAllByPeriodicity(Periodicity.WEEKLY)
            .stream()
            .filter(EmailSubscription::getIsActive)
            .toList();
    }
}

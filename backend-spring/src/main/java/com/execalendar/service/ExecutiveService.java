package com.execalendar.service;

import com.execalendar.model.Executive;
import com.execalendar.repository.ExecutiveRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class ExecutiveService {

    private final ExecutiveRepository executiveRepository;

    public List<Executive> getAllActive() {
        return executiveRepository.findAllByIsActiveTrueOrderByDisplayOrderAsc();
    }

    public Executive getById(Long id) {
        return executiveRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Executive not found: " + id));
    }

    @Transactional
    public Executive addExecutive(String email, String name, String title, String department) {
        if (executiveRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Executive already exists: " + email);
        }
        int order = executiveRepository.findAllByIsActiveTrueOrderByDisplayOrderAsc().size() + 1;
        Executive exec = Executive.builder()
            .email(email.toLowerCase().trim())
            .name(name)
            .title(title)
            .department(department)
            .displayOrder(order)
            .isActive(true)
            .build();
        Executive saved = executiveRepository.save(exec);
        log.info("Added executive: {} ({})", name, email);
        return saved;
    }

    @Transactional
    public Executive updateExecutive(Long id, String name, String title, String department) {
        Executive exec = getById(id);
        if (name != null)       exec.setName(name);
        if (title != null)      exec.setTitle(title);
        if (department != null) exec.setDepartment(department);
        return executiveRepository.save(exec);
    }

    @Transactional
    public void deactivateExecutive(Long id) {
        Executive exec = getById(id);
        exec.setIsActive(false);
        executiveRepository.save(exec);
        log.info("Deactivated executive id={}", id);
    }

    @Transactional
    public List<Executive> reorder(List<Long> orderedIds) {
        for (int i = 0; i < orderedIds.size(); i++) {
            Executive exec = getById(orderedIds.get(i));
            exec.setDisplayOrder(i + 1);
            executiveRepository.save(exec);
        }
        return getAllActive();
    }
}

package com.execalendar.repository;

import com.execalendar.model.Executive;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExecutiveRepository extends JpaRepository<Executive, Long> {
    List<Executive> findAllByIsActiveTrueOrderByDisplayOrderAsc();
    Optional<Executive> findByEmail(String email);
    boolean existsByEmail(String email);
}

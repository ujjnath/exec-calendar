package com.execalendar.repository;

import com.execalendar.model.UserPreference;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserPreferenceRepository extends JpaRepository<UserPreference, Long> {

    List<UserPreference> findAllByUserId(Long userId);

    Optional<UserPreference> findByUserIdAndExecutiveId(Long userId, Long executiveId);

    @Query("SELECT up.executive.id FROM UserPreference up WHERE up.user.id = :userId AND up.isVisible = true")
    List<Long> findVisibleExecutiveIdsByUserId(@Param("userId") Long userId);
}

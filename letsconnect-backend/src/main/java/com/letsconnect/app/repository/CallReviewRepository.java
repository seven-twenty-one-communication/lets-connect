package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.CallReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CallReviewRepository extends JpaRepository<CallReview, UUID> {
    Optional<CallReview> findByCallSessionId(UUID callSessionId);
    boolean existsByCallSessionId(UUID callSessionId);
}

package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.PayoutRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PayoutRequestRepository extends JpaRepository<PayoutRequest, UUID> {
    List<PayoutRequest> findByListenerIdOrderByCreatedAtDesc(UUID listenerId);
}

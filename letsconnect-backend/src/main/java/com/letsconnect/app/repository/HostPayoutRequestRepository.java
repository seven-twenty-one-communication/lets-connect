package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.HostPayoutRequest;
import com.letsconnect.app.model.enums.PayoutStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface HostPayoutRequestRepository extends JpaRepository<HostPayoutRequest, UUID> {
    List<HostPayoutRequest> findByUserIdOrderByCreatedAtDesc(UUID userId);
    List<HostPayoutRequest> findAllByOrderByCreatedAtDesc();
    List<HostPayoutRequest> findByStatusOrderByCreatedAtDesc(PayoutStatus status);
}

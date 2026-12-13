package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.GatewayPaymentEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface GatewayPaymentEventRepository extends JpaRepository<GatewayPaymentEvent, UUID> {
    boolean existsByProviderEventId(String providerEventId);
}

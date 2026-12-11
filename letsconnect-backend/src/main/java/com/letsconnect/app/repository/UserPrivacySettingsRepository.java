package com.letsconnect.app.repository;

import com.letsconnect.app.model.entity.UserPrivacySettings;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface UserPrivacySettingsRepository extends JpaRepository<UserPrivacySettings, UUID> {
}

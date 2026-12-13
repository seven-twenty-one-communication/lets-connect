package com.letsconnect.app.service;

import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

public interface StorageProvider {
    StoredObject uploadAvatar(UUID userId, MultipartFile file);

    void delete(String storageKey);

    record StoredObject(String provider, String storageKey, String publicUrl) {}
}

package com.letsconnect.app.service;

import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

public class S3StorageProvider implements StorageProvider {
    private final String bucketName;
    private final String region;
    private final String accessKeyId;
    private final String secretAccessKey;

    public S3StorageProvider(String bucketName, String region, String accessKeyId, String secretAccessKey) {
        if (isBlank(bucketName) || isBlank(region) || isBlank(accessKeyId) || isBlank(secretAccessKey)) {
            throw new IllegalStateException("S3 credentials are required via environment variables");
        }
        this.bucketName = bucketName;
        this.region = region;
        this.accessKeyId = accessKeyId;
        this.secretAccessKey = secretAccessKey;
    }

    @Override
    public StoredObject uploadAvatar(UUID userId, MultipartFile file) {
        throw new UnsupportedOperationException("S3 upload is not implemented yet");
    }

    @Override
    public void delete(String storageKey) {
        throw new UnsupportedOperationException("S3 delete is not implemented yet");
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}

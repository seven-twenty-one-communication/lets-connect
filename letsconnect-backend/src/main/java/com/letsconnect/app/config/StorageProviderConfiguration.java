package com.letsconnect.app.config;

import com.letsconnect.app.service.DummyStorageProvider;
import com.letsconnect.app.service.S3StorageProvider;
import com.letsconnect.app.service.StorageProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Path;

@Configuration
public class StorageProviderConfiguration {
    @Bean
    @ConditionalOnProperty(name = "callin.providers.storage", havingValue = "dummy", matchIfMissing = true)
    StorageProvider dummyStorageProvider(
            @Value("${storage.dummy.root-path:build/dummy-storage}") String rootPath,
            @Value("${storage.dummy.public-base-url:http://localhost:8080/dev-storage}") String publicBaseUrl
    ) {
        return new DummyStorageProvider(Path.of(rootPath), publicBaseUrl);
    }

    @Bean
    @ConditionalOnProperty(name = "callin.providers.storage", havingValue = "s3")
    StorageProvider s3StorageProvider(
            @Value("${S3_BUCKET_NAME:}") String bucket,
            @Value("${S3_REGION:}") String region,
            @Value("${S3_ACCESS_KEY_ID:}") String accessKeyId,
            @Value("${S3_SECRET_ACCESS_KEY:}") String secretAccessKey
    ) {
        return new S3StorageProvider(bucket, region, accessKeyId, secretAccessKey);
    }
}

package com.letsconnect.app.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;

@Slf4j
public class DummyStorageProvider implements StorageProvider {
    private final Path storageRoot;
    private final String publicBaseUrl;

    public DummyStorageProvider(Path storageRoot, String publicBaseUrl) {
        this.storageRoot = storageRoot;
        this.publicBaseUrl = publicBaseUrl;
    }

    @Override
    public StoredObject uploadAvatar(UUID userId, MultipartFile file) {
        try {
            Files.createDirectories(storageRoot);
            byte[] cleaned = stripExifAndEncodePng(file.getBytes());
            String key = "avatars/" + userId + "/" + UUID.randomUUID() + ".png";
            Path filePath = storageRoot.resolve(key);
            Files.createDirectories(filePath.getParent());
            Files.write(filePath, cleaned, StandardOpenOption.CREATE_NEW);
            String url = publicBaseUrl + "/" + key.replace("\\", "/");
            log.info("DUMMY PROVIDER storage upload key={}", key);
            return new StoredObject("dummy", key, url);
        } catch (IOException exception) {
            throw new IllegalStateException("Avatar upload failed", exception);
        }
    }

    @Override
    public void delete(String storageKey) {
        if (storageKey == null || storageKey.isBlank()) {
            return;
        }
        try {
            Files.deleteIfExists(storageRoot.resolve(storageKey));
            log.info("DUMMY PROVIDER storage delete key={}", storageKey);
        } catch (IOException exception) {
            throw new IllegalStateException("Avatar deletion failed", exception);
        }
    }

    private byte[] stripExifAndEncodePng(byte[] raw) throws IOException {
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(raw));
        if (image == null) {
            throw new IllegalArgumentException("Only image files are supported");
        }
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        if (!ImageIO.write(image, "png", output)) {
            throw new IllegalArgumentException("Unsupported image format");
        }
        return output.toByteArray();
    }
}

package com.letsconnect.app.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.web.multipart.MultipartFile;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.UUID;

@Slf4j
public class S3StorageProvider implements StorageProvider {
    private static final DateTimeFormatter AMZ_DATE_FORMAT =
            DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'");
    private static final DateTimeFormatter DATE_STAMP_FORMAT =
            DateTimeFormatter.ofPattern("yyyyMMdd");

    private final String bucketName;
    private final String region;
    private final String accessKeyId;
    private final String secretAccessKey;
    private final HttpClient httpClient;

    public S3StorageProvider(String bucketName, String region, String accessKeyId, String secretAccessKey) {
        if (isBlank(bucketName) || isBlank(region) || isBlank(accessKeyId) || isBlank(secretAccessKey)) {
            throw new IllegalStateException("S3 credentials are required via environment variables");
        }
        this.bucketName = bucketName;
        this.region = region;
        this.accessKeyId = accessKeyId;
        this.secretAccessKey = secretAccessKey;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    @Override
    public StoredObject uploadAvatar(UUID userId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Avatar file must not be empty");
        }
        String original = file.getOriginalFilename() == null ? "avatar.jpg" : file.getOriginalFilename();
        String ext = original.contains(".")
                ? original.substring(original.lastIndexOf('.')).replaceAll("[^a-zA-Z0-9.]", "")
                : ".jpg";
        String key = "avatars/" + userId + "/" + UUID.randomUUID() + ext;
        String contentType = file.getContentType() == null ? "application/octet-stream" : file.getContentType();

        try {
            byte[] payload = file.getBytes();
            sendSignedRequest("PUT", key, contentType, payload);
            String publicUrl = "https://" + host() + "/" + key;
            return new StoredObject("s3", key, publicUrl);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to read avatar file for S3 upload", ex);
        }
    }

    @Override
    public void delete(String storageKey) {
        if (isBlank(storageKey)) {
            return;
        }
        sendSignedRequest("DELETE", storageKey.replaceFirst("^/+", ""), null, new byte[0]);
    }

    private void sendSignedRequest(String method, String objectKey, String contentType, byte[] payload) {
        try {
            ZonedDateTime now = ZonedDateTime.now(ZoneOffset.UTC);
            String amzDate = AMZ_DATE_FORMAT.format(now);
            String dateStamp = DATE_STAMP_FORMAT.format(now);
            String payloadHash = sha256Hex(payload);
            String canonicalUri = "/" + objectKey;

            StringBuilder canonicalHeaders = new StringBuilder();
            String signedHeaders;
            if (contentType != null) {
                canonicalHeaders.append("content-type:").append(contentType).append('\n');
                canonicalHeaders.append("host:").append(host()).append('\n');
                canonicalHeaders.append("x-amz-content-sha256:").append(payloadHash).append('\n');
                canonicalHeaders.append("x-amz-date:").append(amzDate).append('\n');
                signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";
            } else {
                canonicalHeaders.append("host:").append(host()).append('\n');
                canonicalHeaders.append("x-amz-content-sha256:").append(payloadHash).append('\n');
                canonicalHeaders.append("x-amz-date:").append(amzDate).append('\n');
                signedHeaders = "host;x-amz-content-sha256;x-amz-date";
            }

            String canonicalRequest = method + "\n"
                    + canonicalUri + "\n"
                    + "\n"
                    + canonicalHeaders + "\n"
                    + signedHeaders + "\n"
                    + payloadHash;

            String credentialScope = dateStamp + "/" + region + "/s3/aws4_request";
            String stringToSign = "AWS4-HMAC-SHA256\n"
                    + amzDate + "\n"
                    + credentialScope + "\n"
                    + sha256Hex(canonicalRequest.getBytes(StandardCharsets.UTF_8));

            byte[] signingKey = getSignatureKey(secretAccessKey, dateStamp, region, "s3");
            String signature = HexFormat.of().formatHex(hmacSha256(stringToSign, signingKey));
            String authorization = "AWS4-HMAC-SHA256 Credential=" + accessKeyId + "/" + credentialScope
                    + ", SignedHeaders=" + signedHeaders + ", Signature=" + signature;

            HttpRequest.Builder reqBuilder = HttpRequest.newBuilder()
                    .uri(URI.create("https://" + host() + canonicalUri))
                    .timeout(Duration.ofSeconds(15))
                    .header("Host", host())
                    .header("x-amz-content-sha256", payloadHash)
                    .header("x-amz-date", amzDate)
                    .header("Authorization", authorization);

            if (contentType != null) {
                reqBuilder.header("Content-Type", contentType);
            }
            if ("PUT".equals(method)) {
                reqBuilder.PUT(HttpRequest.BodyPublishers.ofByteArray(payload));
            } else {
                reqBuilder.DELETE();
            }

            HttpResponse<String> response = httpClient.send(reqBuilder.build(), HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("S3 {} {} failed with status {}: {}", method, objectKey, response.statusCode(), response.body());
                throw new IllegalStateException("S3 storage request failed with status " + response.statusCode());
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("S3 request interrupted", ex);
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to execute S3 storage request", ex);
        }
    }

    private String host() {
        return bucketName + ".s3." + region + ".amazonaws.com";
    }

    private static byte[] hmacSha256(String data, byte[] key) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
    }

    private static byte[] getSignatureKey(String key, String dateStamp, String regionName, String serviceName)
            throws Exception {
        byte[] kSecret = ("AWS4" + key).getBytes(StandardCharsets.UTF_8);
        byte[] kDate = hmacSha256(dateStamp, kSecret);
        byte[] kRegion = hmacSha256(regionName, kDate);
        byte[] kService = hmacSha256(serviceName, kRegion);
        return hmacSha256("aws4_request", kService);
    }

    private static String sha256Hex(byte[] bytes) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        return HexFormat.of().formatHex(md.digest(bytes));
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}

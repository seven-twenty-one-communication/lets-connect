package com.letsconnect.app.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.letsconnect.app.dto.VoiceCredentials;

import javax.crypto.Cipher;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

public class ZegoVoiceProvider implements VoiceProvider {
    private static final String IV_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";
    private final long appId;
    private final byte[] serverSecret;
    private final int tokenTtlSeconds;
    private final ObjectMapper objectMapper;
    private final SecureRandom secureRandom = new SecureRandom();

    public ZegoVoiceProvider(String appId, String serverSecret, int tokenTtlSeconds, ObjectMapper objectMapper) {
        try {
            this.appId = Long.parseUnsignedLong(appId);
        } catch (NumberFormatException exception) {
            throw new IllegalStateException("ZEGOCLOUD_APP_ID must be an unsigned 32-bit integer");
        }
        if (this.appId > 0xFFFF_FFFFL) {
            throw new IllegalStateException("ZEGOCLOUD_APP_ID must be an unsigned 32-bit integer");
        }
        byte[] secret = serverSecret.getBytes(StandardCharsets.UTF_8);
        if (secret.length != 32) {
            throw new IllegalStateException("ZEGOCLOUD_SERVER_SECRET must be exactly 32 bytes");
        }
        if (tokenTtlSeconds < 60 || tokenTtlSeconds > 3600) {
            throw new IllegalStateException("ZEGOCLOUD token lifetime must be between 60 and 3600 seconds");
        }
        this.serverSecret = secret;
        this.tokenTtlSeconds = tokenTtlSeconds;
        this.objectMapper = objectMapper;
    }

    @Override
    public VoiceCredentials issueCredentials(String channelName, UUID participantId) {
        Instant now = Instant.now();
        long expiry = now.plusSeconds(tokenTtlSeconds).getEpochSecond();
        String userId = participantId.toString();
        Map<String, Object> roomClaims = new HashMap<>();
        roomClaims.put("room_id", channelName);
        roomClaims.put("privilege", Map.of("1", 1, "2", 1));
        roomClaims.put("stream_id_list", null);
        String roomPayload = serialize(roomClaims);
        String tokenPayload = serialize(Map.of(
                "app_id", appId,
                "user_id", userId,
                "nonce", secureRandom.nextInt(),
                "ctime", now.getEpochSecond(),
                "expire", expiry,
                "payload", roomPayload
        ));
        try {
            byte[] iv = randomIv();
            Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
            cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(serverSecret, "AES"), new IvParameterSpec(iv));
            byte[] encrypted = cipher.doFinal(tokenPayload.getBytes(StandardCharsets.UTF_8));

            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            DataOutputStream output = new DataOutputStream(bytes);
            output.writeLong(expiry);
            output.writeShort(iv.length);
            output.write(iv);
            output.writeShort(encrypted.length);
            output.write(encrypted);
            return new VoiceCredentials("zego", Long.toUnsignedString(appId), userId,
                    "04" + Base64.getEncoder().encodeToString(bytes.toByteArray()), Instant.ofEpochSecond(expiry));
        } catch (GeneralSecurityException | java.io.IOException exception) {
            throw new IllegalStateException("Unable to generate ZEGOCLOUD access token", exception);
        }
    }

    private byte[] randomIv() {
        byte[] iv = new byte[16];
        for (int index = 0; index < iv.length; index++) {
            iv[index] = (byte) IV_ALPHABET.charAt(secureRandom.nextInt(IV_ALPHABET.length()));
        }
        return iv;
    }

    private String serialize(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Unable to encode ZEGOCLOUD token payload", exception);
        }
    }
}

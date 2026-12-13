package com.letsconnect.app.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import javax.crypto.Cipher;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class ZegoVoiceProviderTest {
    private static final String SECRET = "12345678901234567890123456789012";

    @Test
    void issuesShortLivedTokenBoundToRoomAndParticipant() throws Exception {
        UUID participantId = UUID.randomUUID();
        ZegoVoiceProvider provider = new ZegoVoiceProvider("123456789", SECRET, 600, new ObjectMapper());

        var credentials = provider.issueCredentials("room_test", participantId);

        assertEquals("zego", credentials.provider());
        assertEquals("123456789", credentials.appId());
        assertEquals(participantId.toString(), credentials.userId());
        assertTrue(credentials.token().startsWith("04"));
        assertTrue(credentials.expiresAt().isAfter(java.time.Instant.now()));
        assertTrue(credentials.expiresAt().isBefore(java.time.Instant.now().plusSeconds(601)));

        byte[] binary = Base64.getDecoder().decode(credentials.token().substring(2));
        ByteBuffer fields = ByteBuffer.wrap(binary).order(ByteOrder.BIG_ENDIAN);
        long expiry = fields.getLong();
        int ivLength = Short.toUnsignedInt(fields.getShort());
        byte[] iv = new byte[ivLength];
        fields.get(iv);
        int encryptedLength = Short.toUnsignedInt(fields.getShort());
        byte[] encrypted = new byte[encryptedLength];
        fields.get(encrypted);
        assertEquals(binary.length, fields.position());

        Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
        cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(SECRET.getBytes(StandardCharsets.UTF_8), "AES"),
                new IvParameterSpec(iv));
        String payload = new String(cipher.doFinal(encrypted), StandardCharsets.UTF_8);
        var token = new ObjectMapper().readTree(payload);
        var room = new ObjectMapper().readTree(token.get("payload").asText());
        assertEquals(123456789L, token.get("app_id").longValue());
        assertEquals(participantId.toString(), token.get("user_id").asText());
        assertEquals(expiry, token.get("expire").longValue());
        assertEquals("room_test", room.get("room_id").asText());
        assertEquals(1, room.get("privilege").get("1").intValue());
        assertEquals(1, room.get("privilege").get("2").intValue());
    }

    @Test
    void rejectsInvalidServerCredentialsAndLifetime() {
        assertThrows(IllegalStateException.class,
                () -> new ZegoVoiceProvider("123", "short-secret", 600, new ObjectMapper()));
        assertThrows(IllegalStateException.class,
                () -> new ZegoVoiceProvider("123", SECRET, 3601, new ObjectMapper()));
    }
}

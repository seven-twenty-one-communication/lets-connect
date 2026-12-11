package com.letsconnect.app.service;

import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;

public class Msg91OtpProvider implements OtpProvider {
    private final RestClient restClient;
    private final String authKey;
    private final String templateId;

    public Msg91OtpProvider(String authKey, String templateId) {
        if (authKey == null || authKey.isBlank() || templateId == null || templateId.isBlank()) {
            throw new IllegalStateException("MSG91 auth key and approved OTP template ID are required");
        }
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build()
        );
        requestFactory.setReadTimeout(Duration.ofSeconds(5));
        this.restClient = RestClient.builder()
                .baseUrl("https://control.msg91.com")
                .requestFactory(requestFactory)
                .build();
        this.authKey = authKey;
        this.templateId = templateId;
    }

    @Override
    public void deliver(String phoneNumber, String otp) {
        String mobile = phoneNumber.startsWith("+") ? phoneNumber.substring(1) : phoneNumber;
        String uri = UriComponentsBuilder.fromPath("/api/v5/otp")
                .queryParam("template_id", templateId)
                .queryParam("mobile", mobile)
                .queryParam("otp", otp)
                .queryParam("otp_length", "6")
                .build()
                .encode()
                .toUriString();
        try {
            Map<?, ?> response = restClient.post()
                    .uri(uri)
                    .header("authkey", authKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of())
                    .retrieve()
                    .body(Map.class);
            if (response == null || !"success".equalsIgnoreCase(String.valueOf(response.get("type")))) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "OTP delivery provider rejected the request");
            }
        } catch (RestClientException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "OTP delivery provider is unavailable");
        }
    }
}

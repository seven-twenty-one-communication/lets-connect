package com.letsconnect.app.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;
import com.letsconnect.app.service.DummyNotificationProvider;
import com.letsconnect.app.service.FirebaseNotificationProvider;
import com.letsconnect.app.service.NotificationProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

import java.io.IOException;

@Configuration
public class NotificationProviderConfiguration {
    @Bean(destroyMethod = "delete")
    @Profile({"staging", "prod", "production"})
    @ConditionalOnProperty(name = "notification.provider", havingValue = "firebase")
    FirebaseApp firebaseApp(@Value("${firebase.project-id:}") String projectId) {
        if (projectId.isBlank()) {
            throw new IllegalStateException("FIREBASE_PROJECT_ID is required when Firebase notifications are enabled");
        }
        try {
            FirebaseOptions options = FirebaseOptions.builder()
                    .setCredentials(GoogleCredentials.getApplicationDefault())
                    .setProjectId(projectId)
                    .build();
            return FirebaseApp.initializeApp(options, "callin-notifications");
        } catch (IOException exception) {
            throw new IllegalStateException("Firebase application credentials are unavailable", exception);
        }
    }

    @Bean
    @Profile({"staging", "prod", "production"})
    @ConditionalOnProperty(name = "notification.provider", havingValue = "firebase")
    NotificationProvider firebaseNotificationProvider(FirebaseApp firebaseApp) {
        return new FirebaseNotificationProvider(FirebaseMessaging.getInstance(firebaseApp));
    }

    @Bean
    @Profile({"local", "dev", "test"})
    @ConditionalOnProperty(name = "notification.provider", havingValue = "mock")
    NotificationProvider mockNotificationProvider() {
        return new DummyNotificationProvider();
    }

    @Bean
    @ConditionalOnProperty(name = "notification.provider", havingValue = "disabled", matchIfMissing = true)
    NotificationProvider disabledNotificationProvider() {
        return (deviceToken, title, body, data) -> {
            throw new IllegalStateException("Notification provider is not configured");
        };
    }
}

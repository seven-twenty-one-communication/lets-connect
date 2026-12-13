package com.letsconnect.app.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Set;

@Component
public class ProviderProfileGuard implements ApplicationRunner {
    private static final Set<String> PRODUCTION_PROFILES = Set.of("staging", "prod", "production");
    private static final Set<String> NON_PRODUCTION_PROFILES = Set.of("local", "dev", "test");

    private final Environment environment;

    public ProviderProfileGuard(Environment environment) {
        this.environment = environment;
    }

    @Override
    public void run(ApplicationArguments args) {
        Set<String> activeProfiles = Set.copyOf(Arrays.asList(environment.getActiveProfiles()));
        boolean hasProduction = activeProfiles.stream().anyMatch(PRODUCTION_PROFILES::contains);
        boolean hasNonProduction = activeProfiles.stream().anyMatch(NON_PRODUCTION_PROFILES::contains);
        if (hasProduction && hasNonProduction) {
            throw new IllegalStateException("Production and local/test profiles cannot be active together");
        }
        if (hasProduction) {
            rejectIfDummy("otp.provider", Set.of("dummy"));
            rejectIfDummy("payment.provider", Set.of("mock", "dummy"));
            rejectIfDummy("notification.provider", Set.of("mock", "dummy", "disabled"));
            rejectIfDummy("voice.provider", Set.of("mock", "dummy"));
            rejectIfDummy("callin.providers.storage", Set.of("dummy", "mock"));
        }
    }

    private void rejectIfDummy(String propertyName, Set<String> disallowedValues) {
        String value = environment.getProperty(propertyName, "").trim().toLowerCase();
        if (disallowedValues.contains(value)) {
            throw new IllegalStateException(
                    "Dummy provider '" + value + "' is not allowed in production profile for " + propertyName
            );
        }
    }
}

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
    }
}

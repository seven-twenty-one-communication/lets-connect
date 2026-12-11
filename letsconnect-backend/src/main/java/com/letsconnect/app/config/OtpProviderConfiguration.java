package com.letsconnect.app.config;

import com.letsconnect.app.service.OtpProvider;
import com.letsconnect.app.service.UnavailableOtpProvider;
import com.letsconnect.app.service.DummyOtpProvider;
import com.letsconnect.app.service.Msg91OtpProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

import java.time.Clock;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Configuration
public class OtpProviderConfiguration {
    @Bean
    @Profile({"local", "dev", "test"})
    @ConditionalOnProperty(name = "otp.provider", havingValue = "dummy")
    OtpProvider dummyOtpProvider(
            @Value("${otp.dummy.allowed-phone-numbers:}") String allowedPhoneNumbers,
            @Value("${otp.dummy.code:123456}") String dummyCode
    ) {
        Set<String> allowedNumbers = Arrays.stream(allowedPhoneNumbers.split(","))
                .map(String::trim)
                .filter(number -> !number.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
        return new DummyOtpProvider(allowedNumbers, dummyCode);
    }

    @Bean
    @Profile({"staging", "prod", "production"})
    @ConditionalOnProperty(name = "otp.provider", havingValue = "msg91")
    OtpProvider msg91OtpProvider(
            @Value("${msg91.auth-key:}") String authKey,
            @Value("${msg91.otp-template-id:}") String templateId
    ) {
        return new Msg91OtpProvider(authKey, templateId);
    }

    @Bean
    @Profile("!local & !dev & !test & !staging & !prod & !production")
    OtpProvider unavailableOtpProvider() {
        return new UnavailableOtpProvider();
    }

    @Bean
    Clock applicationClock() {
        return Clock.systemUTC();
    }
}

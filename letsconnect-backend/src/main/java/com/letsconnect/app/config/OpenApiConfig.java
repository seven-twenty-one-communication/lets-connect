package com.letsconnect.app.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private static final String BEARER_AUTH_SCHEME = "bearerAuth";

    @Bean
    public OpenAPI letsConnectOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("LetsConnect Voice & Admin API")
                        .version("1.0.0")
                        .description("REST API powering LetsConnect Mobile App, Web Host Leads, and Next.js Admin Portal. "
                                + "Authenticate via POST /api/v1/auth/send-otp & /api/v1/auth/verify-otp, then click 'Authorize' and paste your JWT token.")
                        .contact(new Contact().name("LetsConnect Engineering")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_AUTH_SCHEME))
                .components(new Components()
                        .addSecuritySchemes(BEARER_AUTH_SCHEME, new SecurityScheme()
                                .name(BEARER_AUTH_SCHEME)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Paste the JWT returned from /api/v1/auth/verify-otp (without 'Bearer ' prefix).")));
    }
}

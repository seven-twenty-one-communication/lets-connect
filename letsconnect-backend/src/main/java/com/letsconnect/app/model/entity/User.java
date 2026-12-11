package com.letsconnect.app.model.entity;

import com.letsconnect.app.model.enums.AvatarMode;
import com.letsconnect.app.model.enums.UserRole;
import com.letsconnect.app.model.enums.UserStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "phone_number", nullable = false, unique = true, length = 20)
    private String phoneNumber;

    @Column(nullable = false, length = 50)
    private String nickname;

    @Column(name = "avatar_url", nullable = false, columnDefinition = "TEXT")
    private String avatarUrl;

    @Column(length = 20)
    private String gender;

    @Column(name = "age_group", length = 20)
    private String ageGroup;

    @Column(name = "bio", length = 300)
    private String bio;

    @Column(name = "city", length = 50)
    private String city;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_languages", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "language")
    private List<String> preferredLanguages;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "user_topics",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "category_id")
    )
    @Builder.Default
    private List<Category> topics = List.of();

    @Enumerated(EnumType.STRING)
    @Column(name = "avatar_mode", nullable = false, length = 20)
    @Builder.Default
    private AvatarMode avatarMode = AvatarMode.GENERATED;

    @Column(name = "avatar_storage_provider", length = 40)
    private String avatarStorageProvider;

    @Column(name = "avatar_storage_key", length = 300)
    private String avatarStorageKey;

    @Column(name = "generated_avatar_seed", length = 100)
    private String generatedAvatarSeed;

    @Column(name = "generated_avatar_color", length = 32)
    private String generatedAvatarColor;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private UserRole role = UserRole.USER;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private UserStatus status = UserStatus.ACTIVE;

    @Column(name = "device_token", columnDefinition = "TEXT")
    private String deviceToken;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private ZonedDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private ZonedDateTime updatedAt;
}

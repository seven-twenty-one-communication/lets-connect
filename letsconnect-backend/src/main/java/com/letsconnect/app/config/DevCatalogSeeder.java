package com.letsconnect.app.config;

import com.letsconnect.app.model.entity.Category;
import com.letsconnect.app.model.entity.CoinPackage;
import com.letsconnect.app.model.entity.Gift;
import com.letsconnect.app.model.entity.ListenerProfile;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.model.entity.Wallet;
import com.letsconnect.app.model.enums.KycStatus;
import com.letsconnect.app.model.enums.UserRole;
import com.letsconnect.app.model.enums.UserStatus;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.CoinPackageRepository;
import com.letsconnect.app.repository.GiftRepository;
import com.letsconnect.app.repository.ListenerProfileRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.repository.WalletRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.ZonedDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Component
@ConditionalOnProperty(name = "integrations.mock.seed-demo-hosts", havingValue = "true")
@RequiredArgsConstructor
public class DevCatalogSeeder implements ApplicationRunner {
    private final CategoryRepository categoryRepository;
    private final GiftRepository giftRepository;
    private final CoinPackageRepository coinPackageRepository;
    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final ListenerProfileRepository listenerProfileRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (categoryRepository.count() == 0) {
            categoryRepository.saveAll(List.of(
                    category("Casual Chit-Chat", "casual-chat", 1),
                    category("Late Night Talks", "late-night-talks", 2),
                    category("Music & Movies", "music-movies", 3),
                    category("Gaming & Hobbies", "gaming-hobbies", 4),
                    category("Life & Friendships", "life-friendships", 5),
                    category("Career & College", "career-college", 6)
            ));
        }

        if (giftRepository.count() == 0) {
            giftRepository.saveAll(List.of(
                    gift("Rose", "🌹", 10),
                    gift("Coffee", "☕", 25),
                    gift("Heart", "❤️", 50),
                    gift("Star", "⭐", 100)
            ));
        }

        if (coinPackageRepository.count() == 0) {
            coinPackageRepository.saveAll(List.of(
                    coinPackage("com.connecto.coins_50", 50, 0, "Starter Coins", "49.00"),
                    coinPackage("com.connecto.coins_120", 120, 20, "Popular Coins", "99.00"),
                    coinPackage("com.connecto.coins_350", 350, 50, "Value Coins", "249.00"),
                    coinPackage("com.connecto.coins_800", 800, 150, "Mega Coins", "499.00")
            ));
        }

        if (listenerProfileRepository.count() == 0) {
            seedDemoHosts();
        }
    }

    private void seedDemoHosts() {
        Map<String, Category> bySlug = categoryRepository.findAll().stream()
                .collect(Collectors.toMap(Category::getSlug, Function.identity(), (a, b) -> a));

        createHost(
                "+919000000101",
                "Ananya Sharma",
                "https://api.dicebear.com/7.x/avataaars/png?seed=Ananya",
                "Female",
                "23-28",
                List.of("Hindi", "English"),
                "Warm listener for late-night overthinking, indie playlists, and honest friendship chats.",
                15,
                "4.95",
                148,
                bySlug,
                List.of("late-night-talks", "life-friendships", "music-movies")
        );
        createHost(
                "+919000000102",
                "Kabir Verma",
                "https://api.dicebear.com/7.x/avataaars/png?seed=Kabir",
                "Male",
                "25-30",
                List.of("English", "Hindi"),
                "Startup founder & night owl. Let's talk career pivots, college pressure, or just chill.",
                20,
                "4.88",
                94,
                bySlug,
                List.of("career-college", "casual-chat")
        );
        createHost(
                "+919000000103",
                "Meera Nair",
                "https://api.dicebear.com/7.x/avataaars/png?seed=Meera",
                "Female",
                "22-27",
                List.of("English", "Tamil", "Hindi"),
                "Zero judgment space for relationship vent sessions, cinema deep-dives, and calm conversations.",
                12,
                "4.92",
                210,
                bySlug,
                List.of("life-friendships", "music-movies", "late-night-talks")
        );
        createHost(
                "+919000000104",
                "Rohan Kulkarni",
                "https://api.dicebear.com/7.x/avataaars/png?seed=Rohan",
                "Male",
                "21-26",
                List.of("Marathi", "Hindi", "English"),
                "Esports fan, anime nerd, and easygoing friend whenever you want lighthearted banter.",
                10,
                "4.81",
                76,
                bySlug,
                List.of("gaming-hobbies", "casual-chat")
        );
        createHost(
                "+919000000105",
                "Divya Reddy",
                "https://api.dicebear.com/7.x/avataaars/png?seed=Divya",
                "Female",
                "24-29",
                List.of("Telugu", "English", "Hindi"),
                "Friendly voice after a long workday. Talk freely about life goals, travel, or everyday stories.",
                18,
                "4.90",
                122,
                bySlug,
                List.of("casual-chat", "career-college", "life-friendships")
        );
        createHost(
                "+919000000106",
                "Arjun Sen",
                "https://api.dicebear.com/7.x/avataaars/png?seed=Arjun",
                "Male",
                "24-30",
                List.of("Bengali", "English", "Hindi"),
                "Lo-fi musician & book lover. Always online for meaningful conversations and acoustic vibes.",
                15,
                "4.86",
                65,
                bySlug,
                List.of("music-movies", "late-night-talks")
        );
        log.info("Seeded 6 verified online MVP companion hosts.");
    }

    private void createHost(
            String phone,
            String nickname,
            String avatarUrl,
            String gender,
            String ageGroup,
            List<String> languages,
            String bio,
            int pricePerMin,
            String rating,
            int completedCalls,
            Map<String, Category> bySlug,
            List<String> categorySlugs
    ) {
        if (userRepository.findByPhoneNumber(phone).isPresent()) {
            return;
        }
        User user = userRepository.save(User.builder()
                .phoneNumber(phone)
                .nickname(nickname)
                .avatarUrl(avatarUrl)
                .gender(gender)
                .ageGroup(ageGroup)
                .preferredLanguages(languages)
                .role(UserRole.LISTENER)
                .status(UserStatus.ACTIVE)
                .build());

        walletRepository.save(Wallet.builder()
                .user(user)
                .coinBalance(100L)
                .earnedCoinsBalance(250L)
                .build());

        HashSet<Category> categories = new HashSet<>();
        for (String slug : categorySlugs) {
            Category cat = bySlug.get(slug);
            if (cat != null) {
                categories.add(cat);
            }
        }

        listenerProfileRepository.save(ListenerProfile.builder()
                .user(user)
                .bio(bio)
                .pricePerMinuteCoins(pricePerMin)
                .payoutPercentage(new BigDecimal("60.00"))
                .isOnline(true)
                .isOnCall(false)
                .lastSeenAt(ZonedDateTime.now())
                .ratingAvg(new BigDecimal(rating))
                .totalReviews(Math.max(12, completedCalls / 2))
                .totalCallsCompleted(completedCalls)
                .kycStatus(KycStatus.VERIFIED)
                .payoutUpiId(nickname.toLowerCase().replace(" ", ".") + "@upi")
                .categories(categories)
                .build());
    }

    private Category category(String name, String slug, int order) {
        return Category.builder().name(name).slug(slug).displayOrder(order).build();
    }

    private Gift gift(String name, String emoji, int price) {
        return Gift.builder().name(name).emoji(emoji).coinPrice(price).build();
    }

    private CoinPackage coinPackage(String productId, int coins, int bonus, String title, String price) {
        return CoinPackage.builder()
                .playProductId(productId)
                .coinAmount(coins)
                .bonusCoins(bonus)
                .priceInInr(new BigDecimal(price))
                .displayTitle(title)
                .build();
    }
}

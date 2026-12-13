package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.Category;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/topics")
@RequiredArgsConstructor
public class TopicController {
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final AuthenticatedUser authenticatedUser;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getTopics(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "true") boolean activeOnly
    ) {
        List<Category> categories = activeOnly
                ? categoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc()
                : categoryRepository.findAll();
        String query = q == null ? "" : q.trim().toLowerCase();
        return ResponseEntity.ok(categories.stream()
                .filter(category -> query.isBlank()
                        || category.getName().toLowerCase().contains(query)
                        || category.getSlug().toLowerCase().contains(query))
                .sorted(java.util.Comparator.comparing(Category::getDisplayOrder))
                .map(this::topicResponse)
                .toList());
    }

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getMyTopics() {
        User user = userRepository.findById(authenticatedUser.currentUserId()).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(user.getTopics().stream().map(this::topicResponse).toList());
    }

    @PutMapping("/me")
    @Transactional
    public ResponseEntity<?> saveMyTopics(@Valid @RequestBody SaveTopicsRequest request) {
        User user = userRepository.findById(authenticatedUser.currentUserId()).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        if (request.getTopicIds() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "topicIds is required"));
        }
        List<Integer> distinctIds = request.getTopicIds().stream().distinct().toList();
        if (distinctIds.size() > 10) {
            return ResponseEntity.badRequest().body(Map.of("message", "Maximum 10 topics allowed"));
        }
        List<Category> categories = categoryRepository.findAllById(distinctIds);
        if (categories.size() != distinctIds.size() || categories.stream().anyMatch(topic -> !Boolean.TRUE.equals(topic.getIsActive()))) {
            return ResponseEntity.badRequest().body(Map.of("message", "One or more topics are invalid or inactive"));
        }
        user.setTopics(new ArrayList<>(categories));
        userRepository.save(user);
        return ResponseEntity.ok(user.getTopics().stream().map(this::topicResponse).toList());
    }

    @DeleteMapping("/me/{topicId}")
    @Transactional
    public ResponseEntity<?> removeMyTopic(@PathVariable Integer topicId) {
        User user = userRepository.findById(authenticatedUser.currentUserId()).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        user.setTopics(user.getTopics().stream().filter(topic -> !topic.getId().equals(topicId)).toList());
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("status", "REMOVED", "topicId", topicId));
    }

    private Map<String, Object> topicResponse(Category category) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", category.getId());
        row.put("name", category.getName());
        row.put("slug", category.getSlug());
        row.put("isActive", category.getIsActive());
        return row;
    }

    @Data
    public static class SaveTopicsRequest {
        @Size(max = 10)
        private List<Integer> topicIds;
    }
}

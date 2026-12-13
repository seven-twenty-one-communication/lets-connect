package com.letsconnect.app.controller;

import com.letsconnect.app.model.entity.Category;
import com.letsconnect.app.model.entity.User;
import com.letsconnect.app.repository.CategoryRepository;
import com.letsconnect.app.repository.UserRepository;
import com.letsconnect.app.service.AuthenticatedUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class TopicControllerTest {
    private CategoryRepository categoryRepository;
    private UserRepository userRepository;
    private TopicController topicController;
    private UUID userId;
    private User user;

    @BeforeEach
    void setUp() {
        categoryRepository = mock(CategoryRepository.class);
        userRepository = mock(UserRepository.class);
        AuthenticatedUser authenticatedUser = mock(AuthenticatedUser.class);
        topicController = new TopicController(categoryRepository, userRepository, authenticatedUser);
        userId = UUID.randomUUID();
        user = User.builder().phoneNumber("+919876543210").nickname("u").topics(List.of()).build();
        user.setId(userId);
        when(authenticatedUser.currentUserId()).thenReturn(userId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
    }

    @Test
    void saveTopicsRejectsMoreThanTenTopics() {
        TopicController.SaveTopicsRequest request = new TopicController.SaveTopicsRequest();
        request.setTopicIds(List.of(1,2,3,4,5,6,7,8,9,10,11));

        var response = topicController.saveMyTopics(request);

        assertEquals(org.springframework.http.HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

    @Test
    void saveTopicsPersistsValidSelections() {
        Category c1 = Category.builder().id(1).name("A").slug("a").isActive(true).displayOrder(1).build();
        Category c2 = Category.builder().id(2).name("B").slug("b").isActive(true).displayOrder(2).build();
        when(categoryRepository.findAllById(List.of(1, 2))).thenReturn(List.of(c1, c2));

        TopicController.SaveTopicsRequest request = new TopicController.SaveTopicsRequest();
        request.setTopicIds(List.of(1, 2));
        var response = topicController.saveMyTopics(request);

        assertEquals(org.springframework.http.HttpStatus.OK, response.getStatusCode());
        verify(userRepository).save(user);
    }
}

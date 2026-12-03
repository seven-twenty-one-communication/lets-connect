import React, {useState} from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {submitCallReview} from '../api/client';
import {Colors} from '../theme/colors';

const FEEDBACK_TAGS = ['Great Listener', 'Friendly', 'Fun Talk', 'Supportive'];

interface PostCallReviewModalProps {
  callSessionId: string | null;
  peerNickname: string;
  onClose: () => void;
}

export default function PostCallReviewModal({
  callSessionId,
  peerNickname,
  onClose,
}: PostCallReviewModalProps) {
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Great Listener']);
  const [reviewText, setReviewText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!callSessionId) return null;

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag],
    );
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await submitCallReview(callSessionId, {
        rating,
        feedbackTags: selectedTags.join(','),
        reviewText: reviewText.trim() || undefined,
      });
    } catch {
      // Non-blocking review close
    } finally {
      setIsSubmitting(false);
      onClose();
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>How was your call with {peerNickname}?</Text>
          <Text style={styles.subtitle}>Your rating helps keep Connecto friendly.</Text>

          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map(star => (
              <TouchableOpacity key={star} onPress={() => setRating(star)}>
                <Text
                  style={[
                    styles.star,
                    star <= rating && {color: Colors.coins},
                  ]}>
                  ★
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.tagsWrap}>
            {FEEDBACK_TAGS.map(tag => {
              const active = selectedTags.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  onPress={() => toggleTag(tag)}
                  style={[styles.tagChip, active && styles.tagChipActive]}>
                  <Text style={[styles.tagText, active && styles.tagTextActive]}>
                    {tag}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TextInput
            value={reviewText}
            onChangeText={setReviewText}
            placeholder="Optional feedback..."
            placeholderTextColor={Colors.textMuted}
            maxLength={250}
            style={styles.input}
          />

          <TouchableOpacity
            disabled={isSubmitting}
            onPress={handleSubmit}
            style={styles.submitBtn}>
            {isSubmitting ? (
              <ActivityIndicator color={Colors.textPrimary} />
            ) : (
              <Text style={styles.submitText}>Submit Rating</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={onClose} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginVertical: 18,
  },
  star: {
    fontSize: 36,
    color: Colors.surfaceLight,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Colors.surfaceLight,
  },
  tagChipActive: {
    backgroundColor: Colors.primary,
  },
  tagText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  tagTextActive: {
    color: Colors.textPrimary,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 12,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  submitText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  skipBtn: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  skipText: {
    color: Colors.textMuted,
    fontSize: 13,
  },
});

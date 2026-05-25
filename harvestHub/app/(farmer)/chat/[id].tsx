/* eslint-disable react-hooks/exhaustive-deps */
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { MessageItem } from "@/services/messageApi";
import { useAuthStore } from "@/store/authStore";
import { useMessageStore } from "@/store/messageStore";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function formatTime(dateString: string) {
  const d = new Date(dateString);
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function formatDateHeader(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const messageDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  if (messageDate.getTime() === today.getTime()) return "Today";
  if (messageDate.getTime() === yesterday.getTime()) return "Yesterday";
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function getRoleColor(role: string) {
  switch (role) {
    case "BUYER":
      return COLORS.primary;
    case "RIDER":
      return "#F59E0B";
    default:
      return COLORS.gray[500];
  }
}

function getRoleIcon(role: string): keyof typeof Ionicons.glyphMap {
  switch (role) {
    case "BUYER":
      return "cart";
    case "RIDER":
      return "bicycle";
    default:
      return "person";
  }
}

export default function FarmerChatDetailScreen() {
  const { id: participantId } = useLocalSearchParams<{ id: string }>();
  const [text, setText] = useState("");
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);
  const isPollingRef = useRef(false);
  const previousMessageCountRef = useRef(0);
  const hasScrolledInitialRef = useRef(false);

  const { user } = useAuthStore();
  const {
    currentMessages,
    currentParticipant,
    isLoadingMessages,
    isSending,
    hasMoreMessages,
    _initialLoadDone,
    loadMessages,
    loadMoreMessages,
    sendMessage,
    markAsRead,
    clearCurrentChat,
    deleteConversation,
  } = useMessageStore();

  useEffect(() => {
    if (participantId) {
      hasScrolledInitialRef.current = false;
      loadMessages(participantId);
      markAsRead(participantId);
    }
    return () => {
      clearCurrentChat();
    };
  }, [participantId]);

  useEffect(() => {
    if (!participantId || !_initialLoadDone) return;

    const pollMessages = async () => {
      if (isPollingRef.current) return;
      isPollingRef.current = true;
      try {
        await loadMessages(participantId);
        markAsRead(participantId);
      } catch (error) {
        console.log("[Farmer Chat Poll] Silent error:", error);
      } finally {
        isPollingRef.current = false;
      }
    };

    const interval = setInterval(pollMessages, 5000);
    return () => clearInterval(interval);
  }, [participantId, _initialLoadDone, loadMessages, markAsRead]);

  useEffect(() => {
    if (
      _initialLoadDone &&
      currentMessages.length > 0 &&
      !hasScrolledInitialRef.current
    ) {
      hasScrolledInitialRef.current = true;
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }, 300);
    }
  }, [_initialLoadDone, currentMessages.length]);

  useEffect(() => {
    if (currentMessages.length > previousMessageCountRef.current) {
      const newCount = currentMessages.length - previousMessageCountRef.current;
      if (previousMessageCountRef.current > 0 && newCount <= 3) {
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    }
    previousMessageCountRef.current = currentMessages.length;
  }, [currentMessages.length]);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, () => {
      setIsKeyboardVisible(true);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardVisible(false);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleSend = useCallback(async () => {
    if (!text.trim() || isSending || !participantId) return;
    const content = text.trim();
    setText("");
    try {
      await sendMessage(participantId, content);
    } catch {
      Alert.alert("Error", "Failed to send message. Please try again.");
    }
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [text, isSending, participantId, sendMessage]);

  const handleMoreOptions = () => {
    Alert.alert("Options", "Choose an action", [
      {
        text: "Delete Conversation",
        style: "destructive",
        onPress: () => {
          Alert.alert(
            "Delete Conversation",
            "Are you sure? This cannot be undone.",
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: async () => {
                  if (participantId) {
                    await deleteConversation(participantId);
                    router.back();
                  }
                },
              },
            ],
          );
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleLoadMore = () => {
    if (participantId && hasMoreMessages) {
      loadMoreMessages(participantId);
    }
  };

  const renderMessage = ({
    item,
    index,
  }: {
    item: MessageItem;
    index: number;
  }) => {
    const isMe = item.senderId === user?.id;
    const isTemp = item.id.startsWith("temp_");

    const showDateHeader =
      index === 0 ||
      formatDateHeader(item.createdAt) !==
        formatDateHeader(currentMessages[index - 1].createdAt);

    return (
      <>
        {showDateHeader && (
          <View style={styles.dateHeader}>
            <Text style={styles.dateHeaderText}>
              {formatDateHeader(item.createdAt)}
            </Text>
          </View>
        )}
        <View
          style={[
            styles.bubbleRow,
            isMe ? styles.bubbleRowRight : styles.bubbleRowLeft,
          ]}
        >
          <View
            style={[
              styles.bubble,
              isMe ? styles.bubbleMe : styles.bubbleOther,
              isTemp && styles.bubbleTemp,
            ]}
          >
            <Text
              style={[
                styles.bubbleText,
                isMe ? styles.bubbleTextMe : styles.bubbleTextOther,
              ]}
            >
              {item.content}
            </Text>
            <View style={styles.bubbleFooter}>
              <Text
                style={[
                  styles.bubbleTime,
                  isMe ? styles.bubbleTimeMe : styles.bubbleTimeOther,
                ]}
              >
                {formatTime(item.createdAt)}
              </Text>
              {isMe && (
                <View style={styles.statusIcon}>
                  {isTemp ? (
                    <Ionicons
                      name="time-outline"
                      size={13}
                      color="rgba(255,255,255,0.6)"
                    />
                  ) : item.isRead ? (
                    <Ionicons
                      name="checkmark-done"
                      size={13}
                      color={COLORS.info}
                    />
                  ) : (
                    <Ionicons
                      name="checkmark-done"
                      size={13}
                      color="rgba(255,255,255,0.6)"
                    />
                  )}
                </View>
              )}
            </View>
          </View>
        </View>
      </>
    );
  };

  const renderQuickReplies = () => {
    const replies =
      currentParticipant?.role === "RIDER"
        ? [
            "Hello, are you available?",
            "I have an order for pickup",
            "When can you come?",
            "Please confirm delivery",
            "Thank you!",
          ]
        : [
            "Yes, it's available!",
            "Very fresh from today's harvest",
            "Let me check for you",
            "Delivery is possible",
            "What quantity do you need?",
            "Thank you for your order!",
          ];

    return (
      <View style={styles.quickRepliesContainer}>
        <Text style={styles.quickRepliesTitle}>Quick Replies</Text>
        <View style={styles.quickRepliesList}>
          {replies.map((reply) => (
            <TouchableOpacity
              key={reply}
              style={styles.quickReplyChip}
              onPress={() => {
                setText(reply);
                inputRef.current?.focus();
              }}
            >
              <Text style={styles.quickReplyText}>{reply}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  if (!_initialLoadDone && isLoadingMessages) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <View style={styles.headerTextWrap}>
              <View
                style={{
                  width: 120,
                  height: 14,
                  backgroundColor: COLORS.gray[200],
                  borderRadius: BORDER_RADIUS.sm,
                }}
              />
              <View
                style={{
                  width: 80,
                  height: 10,
                  backgroundColor: COLORS.gray[200],
                  borderRadius: BORDER_RADIUS.sm,
                  marginTop: 4,
                }}
              />
            </View>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading chat...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentParticipant && _initialLoadDone) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.errorContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={64}
            color={COLORS.gray[400]}
          />
          <Text style={styles.errorText}>User not found</Text>
          <TouchableOpacity
            style={styles.errorBackBtn}
            onPress={() => router.back()}
          >
            <Text style={styles.errorBackText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const roleColor = currentParticipant
    ? getRoleColor(currentParticipant.role)
    : COLORS.primary;

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <View style={styles.headerAvatarWrap}>
            {currentParticipant?.avatar ? (
              <Image
                source={{ uri: currentParticipant.avatar }}
                style={styles.headerAvatar}
              />
            ) : (
              <View
                style={[
                  styles.headerAvatarFallback,
                  { backgroundColor: roleColor + "20" },
                ]}
              >
                <Text style={[styles.headerAvatarText, { color: roleColor }]}>
                  {currentParticipant?.fullName?.charAt(0).toUpperCase() || "?"}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.headerTextWrap}>
            <Text style={styles.headerName} numberOfLines={1}>
              {currentParticipant?.fullName || "Unknown"}
            </Text>
            <View style={styles.headerMeta}>
              <View
                style={[
                  styles.headerRoleBadge,
                  { backgroundColor: roleColor + "15" },
                ]}
              >
                <Ionicons
                  name={getRoleIcon(currentParticipant?.role || "")}
                  size={10}
                  color={roleColor}
                />
                <Text style={[styles.headerRoleText, { color: roleColor }]}>
                  {currentParticipant?.role === "BUYER"
                    ? "Buyer"
                    : currentParticipant?.role === "RIDER"
                      ? "Rider"
                      : currentParticipant?.role || ""}
                </Text>
              </View>
              {currentParticipant?.isVerified && (
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={COLORS.success}
                />
              )}
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.headerActionBtn}
          onPress={handleMoreOptions}
        >
          <Ionicons
            name="ellipsis-vertical"
            size={20}
            color={COLORS.gray[600]}
          />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={{ flex: 1 }}>
            <FlatList
              ref={flatListRef}
              data={currentMessages}
              keyExtractor={(item) => item.id}
              renderItem={renderMessage}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                hasMoreMessages ? (
                  <TouchableOpacity
                    style={styles.loadMoreBtn}
                    onPress={handleLoadMore}
                  >
                    <Text style={styles.loadMoreText}>
                      Load earlier messages
                    </Text>
                  </TouchableOpacity>
                ) : null
              }
              ListEmptyComponent={
                _initialLoadDone ? (
                  <View style={styles.emptyWrap}>
                    <View
                      style={[
                        styles.emptyChatIcon,
                        { backgroundColor: roleColor + "15" },
                      ]}
                    >
                      <Ionicons
                        name="chatbubble-ellipses-outline"
                        size={40}
                        color={roleColor}
                      />
                    </View>
                    <Text style={styles.emptyTitle}>Start a conversation</Text>
                    <Text style={styles.emptySub}>
                      Send a message to{" "}
                      {currentParticipant?.fullName || "this user"}
                    </Text>
                  </View>
                ) : null
              }
            />
          </View>
        </TouchableWithoutFeedback>

        {text.length === 0 &&
          !isKeyboardVisible &&
          currentMessages.length === 0 &&
          _initialLoadDone &&
          renderQuickReplies()}

        <View style={styles.inputBar}>
          <View style={styles.inputWrap}>
            <TextInput
              ref={inputRef}
              value={text}
              onChangeText={setText}
              placeholder="Type a message..."
              placeholderTextColor={COLORS.gray[400]}
              style={styles.input}
              multiline
              maxLength={1000}
            />
          </View>

          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!text.trim() || isSending) && styles.sendBtnDisabled,
            ]}
            onPress={handleSend}
            disabled={!text.trim() || isSending}
            activeOpacity={0.85}
          >
            {isSending ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Ionicons name="send" size={18} color={COLORS.white} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.xl,
  },
  errorText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.lg,
    color: COLORS.gray[600],
  },
  errorBackBtn: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
  },
  errorBackText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  headerInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginLeft: SPACING.sm,
  },
  headerAvatarWrap: {
    marginRight: SPACING.sm,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  headerAvatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  headerAvatarText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
  },
  headerTextWrap: {
    flex: 1,
  },
  headerName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  headerMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    marginTop: 2,
  },
  headerRoleBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    gap: 3,
  },
  headerRoleText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
  },
  headerActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: 10,
    flexGrow: 1,
  },
  loadMoreBtn: {
    alignItems: "center",
    paddingVertical: SPACING.md,
  },
  loadMoreText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "500",
  },
  dateHeader: {
    alignItems: "center",
    marginVertical: SPACING.md,
  },
  dateHeaderText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    backgroundColor: COLORS.gray[100],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    overflow: "hidden",
  },
  bubbleRow: { marginBottom: SPACING.sm, flexDirection: "row" },
  bubbleRowLeft: { justifyContent: "flex-start" },
  bubbleRowRight: { justifyContent: "flex-end" },
  bubble: {
    maxWidth: "78%",
    borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    ...SHADOWS.sm,
  },
  bubbleMe: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 4,
  },
  bubbleTemp: {
    opacity: 0.7,
  },
  bubbleText: { fontSize: FONTS.sizes.md, lineHeight: 20 },
  bubbleTextMe: { color: COLORS.white, fontWeight: "600" },
  bubbleTextOther: { color: COLORS.gray[800], fontWeight: "500" },
  bubbleFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: 4,
    gap: 4,
  },
  bubbleTime: { fontSize: FONTS.sizes.xs },
  bubbleTimeMe: { color: "rgba(255,255,255,0.7)" },
  bubbleTimeOther: { color: COLORS.gray[400] },
  statusIcon: {
    marginLeft: 2,
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.xxl * 2,
  },
  emptyChatIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[700],
  },
  emptySub: {
    marginTop: 4,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    textAlign: "center",
  },
  quickRepliesContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  quickRepliesTitle: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.gray[500],
    marginBottom: SPACING.xs,
  },
  quickRepliesList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.xs,
  },
  quickReplyChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.primary + "15",
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.primary + "30",
  },
  quickReplyText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "500",
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  inputWrap: {
    flex: 1,
    maxHeight: 120,
    backgroundColor: COLORS.gray[100],
    borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.md,
    paddingVertical: Platform.OS === "ios" ? SPACING.sm : 0,
    minHeight: 44,
    justifyContent: "center",
  },
  input: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    maxHeight: 100,
    paddingVertical: Platform.OS === "android" ? SPACING.sm : 0,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});

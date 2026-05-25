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

function formatTime(dateString: string): string {
  const d = new Date(dateString);
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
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
    case "FARMER":
      return COLORS.success;
    case "BUYER":
      return COLORS.primary;
    default:
      return COLORS.gray[500];
  }
}

function getRoleIcon(role: string): keyof typeof Ionicons.glyphMap {
  switch (role) {
    case "FARMER":
      return "leaf";
    case "BUYER":
      return "cart";
    default:
      return "person";
  }
}

function getRoleLabel(role: string) {
  switch (role) {
    case "FARMER":
      return "Farmer";
    case "BUYER":
      return "Buyer";
    default:
      return role;
  }
}

export default function RiderChatDetailScreen() {
  const { id: participantId } = useLocalSearchParams<{ id: string }>();
  const [inputText, setInputText] = useState("");
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

  const { user } = useAuthStore();
  const {
    currentMessages,
    currentParticipant,
    isLoadingMessages,
    isSending,
    hasMoreMessages,
    loadMessages,
    loadMoreMessages,
    sendMessage,
    markAsRead,
    clearCurrentChat,
    deleteConversation,
  } = useMessageStore();

  useEffect(() => {
    if (participantId) {
      loadMessages(participantId);
      markAsRead(participantId);
    }
    return () => {
      clearCurrentChat();
    };
  }, [clearCurrentChat, loadMessages, markAsRead, participantId]);

  useEffect(() => {
    if (!participantId) return;
    const interval = setInterval(() => {
      loadMessages(participantId);
    }, 5000);
    return () => clearInterval(interval);
  }, [loadMessages, participantId]);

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
    if (!inputText.trim() || isSending || !participantId) return;
    const content = inputText.trim();
    setInputText("");
    await sendMessage(participantId, content);
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [inputText, isSending, participantId, sendMessage]);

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
            styles.messageContainer,
            isMe ? styles.myMessageContainer : styles.theirMessageContainer,
          ]}
        >
          <View
            style={[
              styles.messageBubble,
              isMe ? styles.myMessageBubble : styles.theirMessageBubble,
              isTemp && styles.tempBubble,
            ]}
          >
            <Text
              style={[
                styles.messageText,
                isMe ? styles.myMessageText : styles.theirMessageText,
              ]}
            >
              {item.content}
            </Text>
            <View style={styles.messageFooter}>
              <Text
                style={[
                  styles.messageTime,
                  isMe ? styles.myMessageTime : styles.theirMessageTime,
                ]}
              >
                {formatTime(item.createdAt)}
              </Text>
              {isMe && (
                <View style={styles.messageStatus}>
                  {isTemp ? (
                    <Ionicons
                      name="time-outline"
                      size={14}
                      color="rgba(255,255,255,0.6)"
                    />
                  ) : item.isRead ? (
                    <Ionicons
                      name="checkmark-done"
                      size={14}
                      color={COLORS.info}
                    />
                  ) : (
                    <Ionicons
                      name="checkmark-done"
                      size={14}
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

  const renderQuickReplies = () => (
    <View style={styles.quickRepliesContainer}>
      <Text style={styles.quickRepliesTitle}>Quick Replies</Text>
      <View style={styles.quickRepliesList}>
        {[
          "On my way!",
          "I've arrived at pickup",
          "5 minutes away",
          "Order picked up",
          "Delivered successfully!",
          "I'll be there shortly",
        ].map((reply) => (
          <TouchableOpacity
            key={reply}
            style={styles.quickReplyChip}
            onPress={() => {
              setInputText(reply);
              inputRef.current?.focus();
            }}
          >
            <Text style={styles.quickReplyText}>{reply}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  if (isLoadingMessages && currentMessages.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.secondary} />
          <Text style={styles.loadingText}>Loading chat...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentParticipant && !isLoadingMessages) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.errorContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={64}
            color={COLORS.gray[400]}
          />
          <Text style={styles.errorText}>Chat not found</Text>
          <TouchableOpacity
            style={styles.backButtonLarge}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const roleColor = currentParticipant
    ? getRoleColor(currentParticipant.role)
    : COLORS.secondary;

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <View style={styles.avatarContainer}>
            {currentParticipant?.avatar ? (
              <Image
                source={{ uri: currentParticipant.avatar }}
                style={styles.avatar}
              />
            ) : (
              <View
                style={[
                  styles.avatarPlaceholder,
                  { backgroundColor: roleColor + "20" },
                ]}
              >
                <Text style={[styles.avatarText, { color: roleColor }]}>
                  {currentParticipant?.fullName?.charAt(0).toUpperCase() || "?"}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.headerTextContainer}>
            <View style={styles.headerNameRow}>
              <Text style={styles.headerName} numberOfLines={1}>
                {currentParticipant?.fullName || "Unknown"}
              </Text>
              {currentParticipant?.isVerified && (
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={COLORS.success}
                />
              )}
            </View>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.roleBadge,
                  { backgroundColor: roleColor + "20" },
                ]}
              >
                <Ionicons
                  name={getRoleIcon(currentParticipant?.role || "")}
                  size={10}
                  color={roleColor}
                />
                <Text style={[styles.roleText, { color: roleColor }]}>
                  {getRoleLabel(currentParticipant?.role || "")}
                </Text>
              </View>
              {currentParticipant?.farmName && (
                <Text style={styles.farmNameText} numberOfLines={1}>
                  {currentParticipant.farmName}
                </Text>
              )}
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.headerButton}
          onPress={handleMoreOptions}
        >
          <Ionicons
            name="ellipsis-vertical"
            size={22}
            color={COLORS.gray[600]}
          />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.chatContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.messagesWrapper}>
            <FlatList
              ref={flatListRef}
              data={currentMessages}
              keyExtractor={(item) => item.id}
              renderItem={renderMessage}
              contentContainerStyle={styles.messagesList}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() =>
                flatListRef.current?.scrollToEnd({ animated: false })
              }
              onLayout={() =>
                flatListRef.current?.scrollToEnd({ animated: false })
              }
              ListHeaderComponent={
                hasMoreMessages ? (
                  <TouchableOpacity
                    style={styles.loadMoreBtn}
                    onPress={handleLoadMore}
                  >
                    {isLoadingMessages ? (
                      <ActivityIndicator
                        size="small"
                        color={COLORS.secondary}
                      />
                    ) : (
                      <Text style={styles.loadMoreText}>
                        Load earlier messages
                      </Text>
                    )}
                  </TouchableOpacity>
                ) : currentMessages.length === 0 ? (
                  <View style={styles.emptyChat}>
                    <View
                      style={[
                        styles.emptyChatIcon,
                        { backgroundColor: roleColor + "15" },
                      ]}
                    >
                      <Ionicons
                        name="chatbubbles"
                        size={40}
                        color={roleColor}
                      />
                    </View>
                    <Text style={styles.emptyChatTitle}>
                      Start a conversation
                    </Text>
                    <Text style={styles.emptyChatText}>
                      Send a message to{" "}
                      {currentParticipant?.fullName || "this user"}
                    </Text>
                  </View>
                ) : null
              }
            />
          </View>
        </TouchableWithoutFeedback>

        {inputText.length === 0 && !isKeyboardVisible && renderQuickReplies()}

        <View style={styles.inputContainer}>
          <View style={styles.textInputContainer}>
            <TextInput
              ref={inputRef}
              style={styles.textInput}
              placeholder="Type a message..."
              placeholderTextColor={COLORS.gray[400]}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={1000}
              returnKeyType="default"
            />
          </View>

          <TouchableOpacity
            style={[
              styles.sendButton,
              (!inputText.trim() || isSending) && styles.sendButtonDisabled,
            ]}
            onPress={handleSend}
            disabled={!inputText.trim() || isSending}
          >
            {isSending ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Ionicons name="send" size={20} color={COLORS.white} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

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
  backButtonLarge: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.lg,
  },
  backButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  headerInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginLeft: SPACING.xs,
  },
  avatarContainer: {
    position: "relative",
    marginRight: SPACING.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
  },
  headerTextContainer: {
    flex: 1,
  },
  headerNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  headerName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    flexShrink: 1,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
    gap: SPACING.sm,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    gap: 3,
  },
  roleText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
  },
  farmNameText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    flex: 1,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },

  chatContainer: {
    flex: 1,
  },
  messagesWrapper: {
    flex: 1,
  },
  messagesList: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    flexGrow: 1,
  },
  loadMoreBtn: {
    alignItems: "center",
    paddingVertical: SPACING.md,
  },
  loadMoreText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.secondary,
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

  messageContainer: {
    marginVertical: 4,
    maxWidth: "80%",
  },
  myMessageContainer: {
    alignSelf: "flex-end",
  },
  theirMessageContainer: {
    alignSelf: "flex-start",
  },
  messageBubble: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.xl,
  },
  myMessageBubble: {
    backgroundColor: COLORS.secondary,
    borderBottomRightRadius: 4,
  },
  theirMessageBubble: {
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 4,
    ...SHADOWS.sm,
  },
  tempBubble: {
    opacity: 0.7,
  },
  messageText: {
    fontSize: FONTS.sizes.md,
    lineHeight: 22,
  },
  myMessageText: {
    color: COLORS.white,
  },
  theirMessageText: {
    color: COLORS.gray[800],
  },
  messageFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: 4,
    gap: 4,
  },
  messageTime: {
    fontSize: FONTS.sizes.xs,
  },
  myMessageTime: {
    color: "rgba(255,255,255,0.7)",
  },
  theirMessageTime: {
    color: COLORS.gray[400],
  },
  messageStatus: {
    marginLeft: 2,
  },

  emptyChat: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  emptyChatTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.xs,
  },
  emptyChatText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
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
    backgroundColor: COLORS.secondary + "15",
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.secondary + "30",
  },
  quickReplyText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.secondary,
    fontWeight: "500",
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    gap: SPACING.sm,
  },
  textInputContainer: {
    flex: 1,
    backgroundColor: COLORS.gray[100],
    borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.md,
    paddingVertical: Platform.OS === "ios" ? SPACING.sm : 0,
    maxHeight: 120,
    minHeight: 44,
    justifyContent: "center",
  },
  textInput: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    maxHeight: 100,
    paddingVertical: Platform.OS === "android" ? SPACING.sm : 0,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});

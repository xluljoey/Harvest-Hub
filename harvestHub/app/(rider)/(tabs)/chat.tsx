import { BORDER_RADIUS, COLORS, FONTS, SPACING } from "@/constants/theme";

import { ConversationItem } from "@/services/messageApi";
import { useMessageStore } from "@/store/messageStore";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function formatTime(dateString: string): string {
  const d = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return "Now";
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function getRoleIcon(role: string) {
  switch (role) {
    case "FARMER":
      return { name: "leaf" as const, color: COLORS.success };
    case "BUYER":
      return { name: "cart" as const, color: COLORS.primary };
    default:
      return { name: "person" as const, color: COLORS.gray[500] };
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

function getAvatarColor(role: string) {
  switch (role) {
    case "FARMER":
      return COLORS.success;
    case "BUYER":
      return COLORS.primary;
    default:
      return COLORS.gray[500];
  }
}

export default function RiderChatScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const {
    conversations,
    totalUnread,
    isLoadingConversations,
    loadConversations,
    loadUnreadCount,
    deleteConversation,
  } = useMessageStore();

  useFocusEffect(
    useCallback(() => {
      loadConversations();
      loadUnreadCount();
    }, [loadConversations, loadUnreadCount]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadConversations();
    await loadUnreadCount();
    setRefreshing(false);
  }, [loadConversations, loadUnreadCount]);

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((c) => {
      const name = c.participant.fullName.toLowerCase();
      const farm = (c.participant.farmName || "").toLowerCase();
      const msg = (c.lastMessage?.content || "").toLowerCase();
      return (
        name.includes(query) || farm.includes(query) || msg.includes(query)
      );
    });
  }, [searchQuery, conversations]);

  const handleDeleteConversation = (conv: ConversationItem) => {
    Alert.alert(
      "Delete Conversation",
      `Delete your conversation with ${conv.participant.fullName}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteConversation(conv.id),
        },
      ],
    );
  };

  const renderConversation = ({ item }: { item: ConversationItem }) => {
    const roleIcon = getRoleIcon(item.participant.role);
    const avatarColor = getAvatarColor(item.participant.role);

    return (
      <TouchableOpacity
        style={[
          styles.conversationCard,
          item.unreadCount > 0 && styles.conversationCardUnread,
        ]}
        onPress={() =>
          router.push(`/(rider)/chat/${item.participant.id}` as any)
        }
        onLongPress={() => handleDeleteConversation(item)}
        activeOpacity={0.7}
      >
        <View style={styles.avatarContainer}>
          {item.participant.avatar ? (
            <Image
              source={{ uri: item.participant.avatar }}
              style={styles.avatar}
            />
          ) : (
            <View
              style={[
                styles.avatarPlaceholder,
                { backgroundColor: avatarColor + "20" },
              ]}
            >
              <Text style={[styles.avatarText, { color: avatarColor }]}>
                {item.participant.fullName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View
            style={[styles.roleIconBadge, { backgroundColor: roleIcon.color }]}
          >
            <Ionicons name={roleIcon.name} size={10} color={COLORS.white} />
          </View>
        </View>

        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <View style={styles.nameRow}>
              <Text
                style={[
                  styles.participantName,
                  item.unreadCount > 0 && styles.participantNameUnread,
                ]}
                numberOfLines={1}
              >
                {item.participant.fullName}
              </Text>
              {item.participant.isVerified && (
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={COLORS.success}
                />
              )}
            </View>
            {item.lastMessage && (
              <Text
                style={[
                  styles.timeText,
                  item.unreadCount > 0 && styles.timeTextUnread,
                ]}
              >
                {formatTime(item.lastMessage.createdAt)}
              </Text>
            )}
          </View>

          <View style={styles.metaRow}>
            <View
              style={[
                styles.roleBadge,
                { backgroundColor: roleIcon.color + "15" },
              ]}
            >
              <Ionicons name={roleIcon.name} size={10} color={roleIcon.color} />
              <Text style={[styles.roleText, { color: roleIcon.color }]}>
                {getRoleLabel(item.participant.role)}
              </Text>
            </View>
            {item.participant.farmName && (
              <Text style={styles.farmName} numberOfLines={1}>
                {item.participant.farmName}
              </Text>
            )}
          </View>

          {item.lastMessage && (
            <View style={styles.messageRow}>
              {item.lastMessage.isSentByMe && (
                <Text style={styles.youPrefix}>You: </Text>
              )}
              <Text
                style={[
                  styles.lastMessage,
                  item.unreadCount > 0 && styles.lastMessageUnread,
                ]}
                numberOfLines={1}
              >
                {item.lastMessage.content}
              </Text>
              {item.unreadCount > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>
                    {item.unreadCount > 9 ? "9+" : item.unreadCount}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Ionicons
          name="chatbubbles-outline"
          size={64}
          color={COLORS.gray[300]}
        />
      </View>
      <Text style={styles.emptyTitle}>
        {searchQuery ? "No Conversations Found" : "No Messages Yet"}
      </Text>
      <Text style={styles.emptyMessage}>
        {searchQuery
          ? "No conversations match your search"
          : "Messages from farmers will appear here when they reach out about deliveries"}
      </Text>
      {searchQuery && (
        <TouchableOpacity
          style={styles.clearSearchButton}
          onPress={() => setSearchQuery("")}
        >
          <Text style={styles.clearSearchText}>Clear Search</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  if (isLoadingConversations && conversations.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Messages</Text>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.secondary} />
          <Text style={styles.loadingText}>Loading conversations...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Messages</Text>
          {totalUnread > 0 && (
            <Text style={styles.headerSubtitle}>
              {totalUnread} unread message{totalUnread > 1 ? "s" : ""}
            </Text>
          )}
        </View>
      </View>

      {conversations.length > 0 && (
        <View style={styles.searchSection}>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={COLORS.gray[400]} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search conversations..."
              placeholderTextColor={COLORS.gray[400]}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={COLORS.gray[400]}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <FlatList
        data={filteredConversations}
        keyExtractor={(item) => item.id}
        renderItem={renderConversation}
        contentContainerStyle={[
          styles.listContent,
          filteredConversations.length === 0 && styles.listContentEmpty,
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.secondary]}
            tintColor={COLORS.secondary}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  headerTitle: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.secondary,
    marginTop: 2,
  },

  searchSection: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.gray[100],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: SPACING.sm + 2,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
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

  listContent: {
    flexGrow: 1,
  },
  listContentEmpty: {
    flex: 1,
  },

  conversationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  conversationCardUnread: {
    backgroundColor: COLORS.secondary + "08",
  },
  avatarContainer: {
    position: "relative",
    marginRight: SPACING.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
  },
  roleIconBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.white,
  },

  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  nameRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginRight: SPACING.sm,
  },
  participantName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    flexShrink: 1,
  },
  participantNameUnread: {
    fontWeight: "700",
  },
  timeText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },
  timeTextUnread: {
    color: COLORS.secondary,
    fontWeight: "600",
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: 4,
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
  farmName: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    flex: 1,
  },

  messageRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  youPrefix: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  lastMessage: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginRight: SPACING.sm,
  },
  lastMessageUnread: {
    color: COLORS.gray[700],
    fontWeight: "500",
  },
  unreadBadge: {
    backgroundColor: COLORS.secondary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.white,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.sm,
  },
  emptyMessage: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
  },
  clearSearchButton: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.secondary + "15",
    borderRadius: BORDER_RADIUS.lg,
  },
  clearSearchText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.secondary,
  },
});

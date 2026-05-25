import { BORDER_RADIUS, COLORS, FONTS, SPACING } from "@/constants/theme";
import { ConversationItem } from "@/services/messageApi";
import { useMessageStore } from "@/store/messageStore";

import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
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

const formatTimeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export default function ChatListScreen() {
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

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.participant.fullName
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      (conv.participant.farmName &&
        conv.participant.farmName
          .toLowerCase()
          .includes(searchQuery.toLowerCase())),
  );

  const handleDeleteConversation = (conv: ConversationItem) => {
    Alert.alert(
      "Delete Conversation",
      `Are you sure you want to delete your conversation with ${conv.participant.fullName}?`,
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

  const getRoleLabel = (role: string) => {
    switch (role) {
      case "FARMER":
        return "Farmer";
      case "RIDER":
        return "Rider";
      case "BUYER":
        return "Buyer";
      default:
        return role;
    }
  };

  const getSubtitle = (conv: ConversationItem) => {
    if (conv.participant.farmName) return conv.participant.farmName;
    return getRoleLabel(conv.participant.role);
  };

  const renderConversation = ({ item }: { item: ConversationItem }) => (
    <TouchableOpacity
      style={styles.conversationCard}
      onPress={() => router.push(`/(buyer)/chat/${item.participant.id}`)}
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
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarPlaceholderText}>
              {item.participant.fullName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.conversationInfo}>
        <View style={styles.nameRow}>
          <Text style={styles.participantName} numberOfLines={1}>
            {item.participant.fullName}
          </Text>
          {item.participant.isVerified && (
            <Ionicons
              name="checkmark-circle"
              size={16}
              color={COLORS.success}
            />
          )}
        </View>
        <Text style={styles.subtitle}>{getSubtitle(item)}</Text>
        {item.lastMessage && (
          <View style={styles.messageRow}>
            {item.lastMessage.isSentByMe && (
              <Text style={styles.sentByMe}>You: </Text>
            )}
            <Text
              style={[
                styles.lastMessage,
                item.unreadCount > 0 && styles.unreadMessage,
              ]}
              numberOfLines={1}
            >
              {item.lastMessage.content}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.metaContainer}>
        {item.lastMessage && (
          <Text
            style={[styles.timeText, item.unreadCount > 0 && styles.unreadTime]}
          >
            {formatTimeAgo(item.lastMessage.createdAt)}
          </Text>
        )}
        {item.unreadCount > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>
              {item.unreadCount > 9 ? "9+" : item.unreadCount}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <Ionicons
          name="chatbubbles-outline"
          size={60}
          color={COLORS.gray[300]}
        />
      </View>
      <Text style={styles.emptyTitle}>No messages yet</Text>
      <Text style={styles.emptySubtitle}>
        Start a conversation with a farmer about their products
      </Text>
      <TouchableOpacity
        style={styles.browseButton}
        onPress={() => router.push("/(buyer)/farmers")}
      >
        <Text style={styles.browseButtonText}>Browse Farmers</Text>
        <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  );

  const renderNoResults = () => (
    <View style={styles.noResultsContainer}>
      <Ionicons name="search-outline" size={48} color={COLORS.gray[300]} />
      <Text style={styles.noResultsText}>No conversations found</Text>
      <Text style={styles.noResultsSubtext}>
        Try searching with a different name
      </Text>
    </View>
  );

  if (isLoadingConversations && conversations.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.title}>Messages</Text>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading conversations...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Messages</Text>
          {totalUnread > 0 && (
            <View style={styles.totalUnreadBadge}>
              <Text style={styles.totalUnreadText}>{totalUnread} new</Text>
            </View>
          )}
        </View>
        {conversations.length > 0 && (
          <View style={styles.searchContainer}>
            <Ionicons
              name="search-outline"
              size={20}
              color={COLORS.gray[400]}
            />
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
        )}
      </View>

      <FlatList
        data={filteredConversations}
        keyExtractor={(item) => item.id}
        renderItem={renderConversation}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          searchQuery.length > 0 ? renderNoResults() : renderEmptyState()
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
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
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  totalUnreadBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  totalUnreadText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.white,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.gray[100],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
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
  listContainer: {
    flexGrow: 1,
    paddingVertical: SPACING.sm,
  },
  conversationCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
  },
  avatarContainer: {
    position: "relative",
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
    backgroundColor: COLORS.primary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarPlaceholderText: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.primary,
  },
  conversationInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  participantName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    maxWidth: "80%",
  },
  subtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 4,
  },
  sentByMe: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  lastMessage: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  unreadMessage: {
    color: COLORS.gray[800],
    fontWeight: "500",
  },
  metaContainer: {
    alignItems: "flex-end",
    marginLeft: SPACING.sm,
  },
  timeText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },
  unreadTime: {
    color: COLORS.primary,
    fontWeight: "500",
  },
  unreadBadge: {
    marginTop: SPACING.xs,
    backgroundColor: COLORS.primary,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  unreadText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.white,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.gray[100],
    marginLeft: SPACING.lg + 56 + SPACING.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
    paddingBottom: 100,
  },
  emptyIcon: {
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
    fontWeight: "600",
    color: COLORS.gray[800],
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    marginBottom: SPACING.xl,
  },
  browseButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.sm,
  },
  browseButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },
  noResultsContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: SPACING.xxl * 2,
  },
  noResultsText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  noResultsSubtext: {
    marginTop: SPACING.xs,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
  },
});

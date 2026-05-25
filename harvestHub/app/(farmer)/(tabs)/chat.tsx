import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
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

function formatChatTime(dateString: string) {
  const d = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return "now";
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) {
    return d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

function getRoleBadge(role: string) {
  switch (role) {
    case "BUYER":
      return { label: "Buyer", color: COLORS.primary, icon: "cart" as const };
    case "RIDER":
      return {
        label: "Rider",
        color: "#F59E0B",
        icon: "bicycle" as const,
      };
    default:
      return {
        label: role,
        color: COLORS.gray[500],
        icon: "person" as const,
      };
  }
}

export default function FarmerChatScreen() {
  const [q, setQ] = useState("");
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
    const query = q.trim().toLowerCase();
    if (!query) return conversations;

    return conversations.filter((c) => {
      const name = c.participant.fullName.toLowerCase();
      const farm = (c.participant.farmName || "").toLowerCase();
      const msg = (c.lastMessage?.content || "").toLowerCase();
      return (
        name.includes(query) || farm.includes(query) || msg.includes(query)
      );
    });
  }, [q, conversations]);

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

  const renderItem = ({ item }: { item: ConversationItem }) => {
    const badge = getRoleBadge(item.participant.role);

    return (
      <TouchableOpacity
        style={styles.row}
        activeOpacity={0.75}
        onPress={() => router.push(`/(farmer)/chat/${item.participant.id}`)}
        onLongPress={() => handleDeleteConversation(item)}
      >
        <View style={styles.avatarWrap}>
          {item.participant.avatar ? (
            <Image
              source={{ uri: item.participant.avatar }}
              style={styles.avatar}
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarText}>
                {item.participant.fullName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.mid}>
          <View style={styles.topLine}>
            <View style={styles.nameContainer}>
              <Text style={styles.name} numberOfLines={1}>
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
                style={[styles.time, item.unreadCount > 0 && styles.timeUnread]}
              >
                {formatChatTime(item.lastMessage.createdAt)}
              </Text>
            )}
          </View>

          <View style={styles.roleBadgeRow}>
            <View
              style={[
                styles.roleBadge,
                { backgroundColor: badge.color + "15" },
              ]}
            >
              <Ionicons name={badge.icon} size={10} color={badge.color} />
              <Text style={[styles.roleBadgeText, { color: badge.color }]}>
                {badge.label}
              </Text>
            </View>
          </View>

          {item.lastMessage && (
            <View style={styles.bottomLine}>
              {item.lastMessage.isSentByMe && (
                <Text style={styles.youPrefix}>You: </Text>
              )}
              <Text
                style={[
                  styles.preview,
                  item.unreadCount > 0 && styles.previewUnread,
                ]}
                numberOfLines={1}
              >
                {item.lastMessage.content}
              </Text>

              {item.unreadCount > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadText}>
                    {item.unreadCount > 9 ? "9+" : item.unreadCount}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <Ionicons name="chevron-forward" size={18} color={COLORS.gray[300]} />
      </TouchableOpacity>
    );
  };

  if (isLoadingConversations && conversations.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Messages</Text>
            <Text style={styles.subtitle}>Chat with buyers & riders</Text>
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
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Messages</Text>
            {totalUnread > 0 && (
              <View style={styles.totalUnreadBadge}>
                <Text style={styles.totalUnreadText}>{totalUnread} new</Text>
              </View>
            )}
          </View>
          <Text style={styles.subtitle}>
            Chat with buyers & riders about orders
          </Text>
        </View>

        <TouchableOpacity
          style={styles.newChatBtn}
          onPress={() => router.push("/(farmer)/riders")}
        >
          <Ionicons name="add" size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {conversations.length > 0 && (
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={COLORS.gray[400]} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search by name or message..."
            placeholderTextColor={COLORS.gray[400]}
            style={styles.searchInput}
          />
          {q.length > 0 && (
            <TouchableOpacity onPress={() => setQ("")}>
              <Ionicons
                name="close-circle"
                size={18}
                color={COLORS.gray[400]}
              />
            </TouchableOpacity>
          )}
        </View>
      )}

      <FlatList
        data={filteredConversations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{
          paddingHorizontal: SPACING.lg,
          paddingBottom: SPACING.xl,
          flexGrow: 1,
        }}
        ItemSeparatorComponent={() => <View style={{ height: SPACING.sm }} />}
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
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="chatbubbles-outline"
                size={60}
                color={COLORS.gray[300]}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {q ? "No conversations found" : "No messages yet"}
            </Text>
            <Text style={styles.emptySubtitle}>
              {q
                ? "Try a different keyword"
                : "Messages from buyers will appear here.\nYou can also message riders directly."}
            </Text>
            {!q && (
              <TouchableOpacity
                style={styles.messageRiderBtn}
                onPress={() => router.push("/(farmer)/riders")}
              >
                <Ionicons name="bicycle" size={18} color={COLORS.white} />
                <Text style={styles.messageRiderText}>Message a Rider</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  subtitle: {
    marginTop: 2,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  totalUnreadBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
  },
  totalUnreadText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.white,
  },
  newChatBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },

  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: SPACING.md,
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

  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    gap: SPACING.md,
    ...SHADOWS.sm,
  },

  avatarWrap: { position: "relative" },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  avatarFallback: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.primary,
  },

  mid: { flex: 1 },
  topLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  nameContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginRight: SPACING.sm,
  },
  name: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.gray[800],
    flexShrink: 1,
  },
  time: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    fontWeight: "700",
  },
  timeUnread: {
    color: COLORS.primary,
  },

  roleBadgeRow: {
    flexDirection: "row",
    marginTop: 2,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    gap: 3,
  },
  roleBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
  },

  bottomLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: 4,
  },
  youPrefix: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  preview: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  previewUnread: {
    color: COLORS.gray[800],
    fontWeight: "600",
  },

  unreadBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  unreadText: { color: COLORS.white, fontSize: 11, fontWeight: "900" },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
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
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
  },
  messageRiderBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.sm,
    marginTop: SPACING.xl,
  },
  messageRiderText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },
});

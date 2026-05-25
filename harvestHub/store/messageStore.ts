/* eslint-disable @typescript-eslint/no-unused-vars */

import {
  deleteConversation as apiDeleteConversation,
  markAsRead as apiMarkAsRead,
  sendMessage as apiSendMessage,
  ConversationItem,
  ConversationParticipant,
  getConversations as fetchConversations,
  getMessages as fetchMessages,
  getUnreadCount as fetchUnreadCount,
  MessageItem,
} from "@/services/messageApi";
import { create } from "zustand";

interface MessageState {
  conversations: ConversationItem[];
  currentMessages: MessageItem[];
  currentParticipant: ConversationParticipant | null;
  totalUnread: number;
  isLoadingConversations: boolean;
  isLoadingMessages: boolean;
  isSending: boolean;
  hasMoreMessages: boolean;
  nextCursor: string | null;
  error: string | null;

  _initialLoadDone: boolean;

  loadConversations: () => Promise<void>;
  loadMessages: (participantId: string) => Promise<void>;
  loadMoreMessages: (participantId: string) => Promise<void>;
  sendMessage: (receiverId: string, content: string) => Promise<void>;
  markAsRead: (participantId: string) => Promise<void>;
  loadUnreadCount: () => Promise<void>;
  deleteConversation: (participantId: string) => Promise<void>;
  clearCurrentChat: () => void;
}

export const useMessageStore = create<MessageState>((set, get) => ({
  conversations: [],
  currentMessages: [],
  currentParticipant: null,
  totalUnread: 0,
  isLoadingConversations: false,
  isLoadingMessages: false,
  isSending: false,
  hasMoreMessages: false,
  nextCursor: null,
  error: null,
  _initialLoadDone: false,

  loadConversations: async () => {
    set({ isLoadingConversations: true, error: null });
    try {
      const conversations = await fetchConversations();
      set({ conversations, isLoadingConversations: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || "Failed to load conversations",
        isLoadingConversations: false,
      });
    }
  },

  loadMessages: async (participantId: string) => {
    const state = get();
    const isFirstLoad = !state._initialLoadDone;

    if (isFirstLoad) {
      set({
        isLoadingMessages: true,
        error: null,
        currentMessages: [],
        nextCursor: null,
      });
    }

    try {
      const data = await fetchMessages(participantId);

      if (isFirstLoad) {
        set({
          currentMessages: data.messages,
          currentParticipant: data.participant,
          hasMoreMessages: data.hasMore,
          nextCursor: data.nextCursor,
          isLoadingMessages: false,
          _initialLoadDone: true,
        });
      } else {
        set((prev) => {
          const existingIds = new Set(
            prev.currentMessages
              .filter((m) => !m.id.startsWith("temp_"))
              .map((m) => m.id),
          );

          const tempMessages = prev.currentMessages.filter((m) =>
            m.id.startsWith("temp_"),
          );

          const serverContents = new Set(
            data.messages.map((m: MessageItem) => m.content),
          );
          const stillPendingTemps = tempMessages.filter(
            (m) => !serverContents.has(m.content),
          );
          const merged = [...data.messages, ...stillPendingTemps];
          merged.sort(
            (a, b) =>
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
          );

          return {
            currentMessages: merged,
            currentParticipant: data.participant,
            hasMoreMessages: data.hasMore,
            nextCursor: data.nextCursor,
          };
        });
      }
    } catch (error: any) {
      if (isFirstLoad) {
        set({
          error: error.response?.data?.message || "Failed to load messages",
          isLoadingMessages: false,
          _initialLoadDone: true,
        });
      } else {
        console.log("[MessageStore] Poll error (silent):", error.message);
      }
    }
  },

  loadMoreMessages: async (participantId: string) => {
    const { nextCursor, hasMoreMessages, isLoadingMessages } = get();
    if (!hasMoreMessages || isLoadingMessages || !nextCursor) return;

    set({ isLoadingMessages: true });
    try {
      const data = await fetchMessages(participantId, nextCursor);
      set((state) => ({
        currentMessages: [...data.messages, ...state.currentMessages],
        hasMoreMessages: data.hasMore,
        nextCursor: data.nextCursor,
        isLoadingMessages: false,
      }));
    } catch (error: any) {
      set({
        error: error.response?.data?.message || "Failed to load more messages",
        isLoadingMessages: false,
      });
    }
  },

  sendMessage: async (receiverId: string, content: string) => {
    set({ isSending: true, error: null });

    const optimisticMessage: MessageItem = {
      id: `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      senderId: "current_user",
      receiverId,
      content,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    set((state) => ({
      currentMessages: [...state.currentMessages, optimisticMessage],
    }));

    try {
      const sentMessage = await apiSendMessage(receiverId, content);

      set((state) => ({
        currentMessages: state.currentMessages.map((m) =>
          m.id === optimisticMessage.id ? sentMessage : m,
        ),
        isSending: false,
      }));

      get().loadConversations();
    } catch (error: any) {
      set((state) => ({
        currentMessages: state.currentMessages.filter(
          (m) => m.id !== optimisticMessage.id,
        ),
        isSending: false,
        error: error.response?.data?.message || "Failed to send message",
      }));
    }
  },

  markAsRead: async (participantId: string) => {
    try {
      await apiMarkAsRead(participantId);

      set((state) => ({
        conversations: state.conversations.map((conv) =>
          conv.id === participantId ? { ...conv, unreadCount: 0 } : conv,
        ),
        currentMessages: state.currentMessages.map((m) => ({
          ...m,
          isRead: true,
        })),
      }));

      get().loadUnreadCount();
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  },

  loadUnreadCount: async () => {
    try {
      const count = await fetchUnreadCount();
      set({ totalUnread: count });
    } catch (error) {
      console.error("Failed to load unread count:", error);
    }
  },

  deleteConversation: async (participantId: string) => {
    try {
      await apiDeleteConversation(participantId);
      set((state) => ({
        conversations: state.conversations.filter(
          (conv) => conv.id !== participantId,
        ),
      }));
    } catch (error: any) {
      set({
        error: error.response?.data?.message || "Failed to delete conversation",
      });
    }
  },

  clearCurrentChat: () => {
    set({
      currentMessages: [],
      currentParticipant: null,
      hasMoreMessages: false,
      nextCursor: null,
      _initialLoadDone: false,
    });
  },
}));

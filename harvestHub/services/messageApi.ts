import apiClient from "@/api/clients";

export interface ConversationParticipant {
  id: string;
  username: string;
  fullName: string;
  avatar: string | null;
  role: "BUYER" | "FARMER" | "RIDER";
  farmName: string | null;
  vehicleType: string | null;
  isVerified: boolean;
}

export interface ConversationItem {
  id: string;
  participant: ConversationParticipant;
  lastMessage: {
    id: string;
    content: string;
    createdAt: string;
    isSentByMe: boolean;
    isRead: boolean;
  } | null;
  unreadCount: number;
}

export interface MessageItem {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface MessagesResponse {
  participant: ConversationParticipant;
  messages: MessageItem[];
  hasMore: boolean;
  nextCursor: string | null;
}
export const getConversations = async (): Promise<ConversationItem[]> => {
  const response = await apiClient.get("/messages/conversations");
  return response.data.data;
};
export const getMessages = async (
  participantId: string,
  cursor?: string,
  limit: number = 30,
): Promise<MessagesResponse> => {
  const params: Record<string, string> = { limit: limit.toString() };
  if (cursor) params.cursor = cursor;

  const response = await apiClient.get(`/messages/${participantId}`, {
    params,
  });
  return response.data.data;
};
export const sendMessage = async (
  receiverId: string,
  content: string,
): Promise<MessageItem> => {
  const response = await apiClient.post("/messages", { receiverId, content });
  return response.data.data;
};

export const markAsRead = async (participantId: string): Promise<void> => {
  await apiClient.patch(`/messages/${participantId}/read`);
};

export const getUnreadCount = async (): Promise<number> => {
  const response = await apiClient.get("/messages/unread-count");
  return response.data.data.unreadCount;
};

export const deleteConversation = async (
  participantId: string,
): Promise<void> => {
  await apiClient.delete(`/messages/${participantId}`);
};

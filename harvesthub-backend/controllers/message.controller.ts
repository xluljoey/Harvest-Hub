import { Response } from "express";
import prisma from "../prisma";
import { AuthRequest } from "../middleware/auth.middleware";
import { ApiResponse } from "../utils/api-response";

type ParticipantResult = {
  id: string;
  username: string;
  fullName: string;
  avatar: string | null;
  role: string;
  farmerProfile: {
    farmName: string;
    verificationStatus: string;
  } | null;
  riderProfile: {
    vehicleType: string;
    verificationStatus: string;
  } | null;
};

const formatParticipant = (participant: ParticipantResult) => ({
  id: participant.id,
  username: participant.username,
  fullName: participant.fullName,
  avatar: participant.avatar,
  role: participant.role,
  farmName: participant.farmerProfile?.farmName || null,
  vehicleType: participant.riderProfile?.vehicleType || null,
  isVerified:
    participant.farmerProfile?.verificationStatus === "VERIFIED" ||
    participant.riderProfile?.verificationStatus === "VERIFIED",
});

const participantSelect = {
  id: true,
  username: true,
  fullName: true,
  avatar: true,
  role: true,
  farmerProfile: {
    select: {
      farmName: true,
      verificationStatus: true,
    },
  },
  riderProfile: {
    select: {
      vehicleType: true,
      verificationStatus: true,
    },
  },
} as const;

export class MessageController {

  static async getConversations(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      const sentMessages = await prisma.message.findMany({
        where: { senderId: userId },
        select: { receiverId: true },
        distinct: ["receiverId"],
      });

      const receivedMessages = await prisma.message.findMany({
        where: { receiverId: userId },
        select: { senderId: true },
        distinct: ["senderId"],
      });

      const participantIds = new Set<string>();
      sentMessages.forEach((m) => participantIds.add(m.receiverId));
      receivedMessages.forEach((m) => participantIds.add(m.senderId));

      const conversations = await Promise.all(
        Array.from(participantIds).map(async (participantId) => {
          const participant = await prisma.user.findUnique({
            where: { id: participantId },
            select: participantSelect,
          });

          if (!participant) return null;

          const lastMessage = await prisma.message.findFirst({
            where: {
              OR: [
                { senderId: userId, receiverId: participantId },
                { senderId: participantId, receiverId: userId },
              ],
            },
            orderBy: { createdAt: "desc" },
          });

          const unreadCount = await prisma.message.count({
            where: {
              senderId: participantId,
              receiverId: userId,
              isRead: false,
            },
          });

          return {
            id: participantId,
            participant: formatParticipant(
              participant as unknown as ParticipantResult
            ),
            lastMessage: lastMessage
              ? {
                  id: lastMessage.id,
                  content: lastMessage.content,
                  createdAt: lastMessage.createdAt,
                  isSentByMe: lastMessage.senderId === userId,
                  isRead: lastMessage.isRead,
                }
              : null,
            unreadCount,
          };
        })
      );

      const validConversations = conversations
        .filter((c): c is NonNullable<typeof c> => c !== null)
        .sort((a, b) => {
          const timeA = a.lastMessage?.createdAt?.getTime() || 0;
          const timeB = b.lastMessage?.createdAt?.getTime() || 0;
          return timeB - timeA;
        });

      ApiResponse.success(
        res,
        validConversations,
        "Conversations retrieved successfully"
      );
    } catch (error) {
      console.error("Error fetching conversations:", error);
      ApiResponse.error(res, "Failed to fetch conversations", 500);
    }
  }

  static async getMessages(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const participantId = req.params.participantId as string;
      const { cursor, limit = "30" } = req.query;

      const take = parseInt(limit as string, 10);

      const participant = await prisma.user.findUnique({
        where: { id: participantId },
        select: participantSelect,
      });

      if (!participant) {
        ApiResponse.error(res, "User not found", 404);
        return;
      }

      const whereClause = {
        OR: [
          { senderId: userId, receiverId: participantId },
          { senderId: participantId, receiverId: userId },
        ],
      };

      const queryOptions: any = {
        where: whereClause,
        orderBy: { createdAt: "desc" as const },
        take: take + 1,
        select: {
          id: true,
          senderId: true,
          receiverId: true,
          content: true,
          isRead: true,
          createdAt: true,
        },
      };

      if (cursor) {
        queryOptions.cursor = { id: cursor as string };
        queryOptions.skip = 1;
      }

      const messages = await prisma.message.findMany(queryOptions);

      const hasMore = messages.length > take;
      const resultMessages = hasMore ? messages.slice(0, take) : messages;

      await prisma.message.updateMany({
        where: {
          senderId: participantId,
          receiverId: userId,
          isRead: false,
        },
        data: {
          isRead: true,
        },
      });

      ApiResponse.success(
        res,
        {
          participant: formatParticipant(
            participant as unknown as ParticipantResult
          ),
          messages: resultMessages.reverse(),
          hasMore,
          nextCursor: hasMore
            ? resultMessages[resultMessages.length - 1]?.id
            : null,
        },
        "Messages retrieved successfully"
      );
    } catch (error) {
      console.error("Error fetching messages:", error);
      ApiResponse.error(res, "Failed to fetch messages", 500);
    }
  }

  static async sendMessage(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { receiverId, content } = req.body;

      if (!receiverId || !content?.trim()) {
        ApiResponse.error(
          res,
          "Receiver ID and message content are required",
          400
        );
        return;
      }

      if (receiverId === userId) {
        ApiResponse.error(
          res,
          "You cannot send a message to yourself",
          400
        );
        return;
      }

      const sender = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true, fullName: true },
      });

      const receiver = await prisma.user.findUnique({
        where: { id: receiverId },
        select: { id: true, role: true },
      });

      if (!sender || !receiver) {
        ApiResponse.error(res, "Sender or receiver not found", 404);
        return;
      }

      const allowedMessaging: Record<string, string[]> = {
        BUYER: ["FARMER", "RIDER"],
        FARMER: ["BUYER", "RIDER"],
        RIDER: ["FARMER", "RIDER"],
      };

      const existingMessage = await prisma.message.findFirst({
        where: {
          OR: [
            { senderId: userId, receiverId },
            { senderId: receiverId, receiverId: userId },
          ],
        },
      });

      const isInitiatingNewConversation = !existingMessage;

      if (isInitiatingNewConversation) {
        const allowed = allowedMessaging[sender.role];
        if (!allowed || !allowed.includes(receiver.role)) {
          ApiResponse.error(
            res,
            `A ${sender.role.toLowerCase()} cannot initiate a conversation with a ${receiver.role.toLowerCase()}`,
            403
          );
          return;
        }
      }

      const message = await prisma.message.create({
        data: {
          senderId: userId,
          receiverId,
          content: content.trim(),
        },
        select: {
          id: true,
          senderId: true,
          receiverId: true,
          content: true,
          isRead: true,
          createdAt: true,
        },
      });

      await prisma.notification.create({
        data: {
          userId: receiverId,
          type: "MESSAGE",
          title: "New Message",
          body: `You have a new message from ${sender.fullName}`,
          data: {
            messageId: message.id,
            senderId: userId,
          },
        },
      });

      ApiResponse.success(res, message, "Message sent successfully", 201);
    } catch (error) {
      console.error("Error sending message:", error);
      ApiResponse.error(res, "Failed to send message", 500);
    }
  }

  static async markMessagesAsRead(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const participantId = req.params.participantId as string;

      const updated = await prisma.message.updateMany({
        where: {
          senderId: participantId,
          receiverId: userId,
          isRead: false,
        },
        data: {
          isRead: true,
        },
      });

      ApiResponse.success(
        res,
        { markedAsRead: updated.count },
        "Messages marked as read"
      );
    } catch (error) {
      console.error("Error marking messages as read:", error);
      ApiResponse.error(res, "Failed to mark messages as read", 500);
    }
  }

  static async getUnreadCount(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      const unreadCount = await prisma.message.count({
        where: {
          receiverId: userId,
          isRead: false,
        },
      });

      ApiResponse.success(
        res,
        { unreadCount },
        "Unread count retrieved"
      );
    } catch (error) {
      console.error("Error fetching unread count:", error);
      ApiResponse.error(res, "Failed to fetch unread count", 500);
    }
  }

  static async deleteConversation(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const participantId = req.params.participantId as string;

      await prisma.message.deleteMany({
        where: {
          OR: [
            { senderId: userId, receiverId: participantId },
            { senderId: participantId, receiverId: userId },
          ],
        },
      });

      ApiResponse.success(res, null, "Conversation deleted successfully");
    } catch (error) {
      console.error("Error deleting conversation:", error);
      ApiResponse.error(res, "Failed to delete conversation", 500);
    }
  }
}
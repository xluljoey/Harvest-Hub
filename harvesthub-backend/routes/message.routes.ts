import { Router } from "express";
import { MessageController } from "../controllers/message.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);

router.get("/conversations", MessageController.getConversations);

router.get("/unread-count", MessageController.getUnreadCount);

router.get("/:participantId", MessageController.getMessages);

router.post("/", MessageController.sendMessage);

router.patch("/:participantId/read", MessageController.markMessagesAsRead);

router.delete("/:participantId", MessageController.deleteConversation);

export default router;

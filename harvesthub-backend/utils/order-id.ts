import prisma from "../prisma";

export async function generateOrderId(): Promise<string> {
  const maxAttempts = 10;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const num = Math.floor(Math.random() * 1000000);
    const padded = num.toString().padStart(6, "0");
    const orderId = `ORD-${padded.slice(0, 3)}-${padded.slice(3, 6)}`;
    const existing = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true },
    });

    if (!existing) {
      return orderId;
    }
  }

  const timestamp = Date.now().toString().slice(-6);
  return `ORD-${timestamp.slice(0, 3)}-${timestamp.slice(3, 6)}`;
}

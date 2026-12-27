import { prisma } from '../config/database';
import { enqueueEmail } from './emailWorker';

export const ORDER_STATUS_MESSAGES: Record<
  string,
  { titleAr: string; msgAr: string; titleEn: string; msgEn: string }
> = {
  PENDING: {
    titleAr: 'طلبك قيد الانتظار',
    msgAr: 'تم استلام طلبك وهو الآن قيد الانتظار للمراجعة.',
    titleEn: 'Order Pending',
    msgEn: 'Your order has been received and is pending review.',
  },
  APPROVED_FOR_PURCHASE: {
    titleAr: 'تمت الموافقة على طلبك للشراء',
    msgAr: 'تمت الموافقة على طلبك للشراء وسيتم استكمال إجراءات التجهيز.',
    titleEn: 'Approved for Purchase',
    msgEn: 'Your order has been approved for purchase.',
  },
  AWAITING_SHIPPING: {
    titleAr: 'طلبك بانتظار الشحن',
    msgAr: 'تم تجهيز طلبك وهو الآن بانتظار الشحن.',
    titleEn: 'Awaiting Shipping',
    msgEn: 'Your order is packed and awaiting shipping.',
  },
  SHIPPED: {
    titleAr: 'تم الشحن',
    msgAr: 'تم شحن طلبك وهو في طريقه إليك.',
    titleEn: 'Order Shipped',
    msgEn: 'Your order has been shipped and is on the way.',
  },
  OUT_FOR_DELIVERY: {
    titleAr: 'جاري توصيل طلبك',
    msgAr: 'طلبك مع مندوب التوصيل وهو الآن في الطريق إليك.',
    titleEn: 'Out for Delivery',
    msgEn: 'Your order is out for delivery.',
  },
  DELIVERED: {
    titleAr: 'تم التوصيل',
    msgAr: 'تم توصيل طلبك بنجاح. شكراً لتسوقك معنا!',
    titleEn: 'Order Delivered',
    msgEn: 'Your order has been delivered. Thank you for shopping with us!',
  },
  PURCHASED: {
    titleAr: 'تم الشراء',
    msgAr: 'تم إغلاق مراجعة طلبك وتحويل حالته إلى تم الشراء.',
    titleEn: 'Order Purchased',
    msgEn: 'Your order review has been closed and marked as Purchased.',
  },
  COMPLETED: {
    titleAr: 'اكتمل الطلب',
    msgAr: 'تم إكمال طلبك بنجاح.',
    titleEn: 'Order Completed',
    msgEn: 'Your order has been completed.',
  },
  REFUNDED: {
    titleAr: 'تم استرجاع الطلب',
    msgAr: 'تم استرجاع قيمة الطلب إلى رصيد محفظتك.',
    titleEn: 'Order Refunded',
    msgEn: 'Your order has been refunded to your wallet balance.',
  },
  CANCELLED: {
    titleAr: 'تم إلغاء الطلب',
    msgAr: 'تم إلغاء طلبك.',
    titleEn: 'Order Cancelled',
    msgEn: 'Your order has been cancelled.',
  },
  REVIEW_REOPENED: {
    titleAr: 'تم إعادة فتح مراجعة الطلب',
    msgAr: 'تم إعادة فتح مراجعة طلبك وتحويله إلى قيد الانتظار وإرجاع المبلغ مؤقتاً للمحفظة.',
    titleEn: 'Order Review Reopened',
    msgEn: 'Your order review has been reopened, moved back to Pending, and temporarily credited to your wallet.',
  },
};

export async function notifyOrderStatusChange(params: {
  userId: string;
  orderId: string;
  status: string;
  notificationType?: string;
  customTitle?: string;
  customMessage?: string;
}): Promise<void> {
  const shortId = params.orderId.slice(0, 8).toUpperCase();
  const templateKey = params.notificationType || params.status;
  const template = ORDER_STATUS_MESSAGES[templateKey] || {
    titleAr: 'تحديث حالة الطلب',
    msgAr: `تم تحديث حالة طلبك إلى ${params.status}.`,
    titleEn: 'Order Update',
    msgEn: `Your order status was updated to ${params.status}.`,
  };

  const title = params.customTitle || `${template.titleEn} / ${template.titleAr} (#${shortId})`;
  const message = params.customMessage || `${template.msgEn}\n${template.msgAr}`;

  await prisma.notification.create({
    data: {
      userId: params.userId,
      orderId: params.orderId,
      title,
      message,
      type: `ORDER_${templateKey}`,
    },
  });

  // Queue email in the background worker so API responses never block on SMTP
  void prisma.user
    .findUnique({
      where: { id: params.userId },
      select: { email: true, name: true },
    })
    .then((user) => {
      if (!user?.email) return;
      enqueueEmail({
        to: user.email,
        subject: `Booki - ${template.titleEn} / ${template.titleAr} (#${shortId})`,
        html: `<div dir="rtl" style="font-family:Arial,sans-serif;padding:20px;">
          <h2>${template.titleAr}</h2>
          <p>${message}</p>
          <hr />
          <div dir="ltr">
            <h3>${template.titleEn}</h3>
            <p>${template.msgEn}</p>
            <p>Order ID: <strong>#${shortId}</strong></p>
          </div>
        </div>`,
        tag: `order:${params.status}:${shortId}`,
      });
    })
    .catch((err) => {
      console.warn('[NOTIFY] Failed to enqueue order email:', err);
    });
}

"use server";
import {revalidatePath} from "next/cache";
import {requireAdmin} from "@/lib/auth/admin";
import {db, uuid} from "@/lib/programs";
import {deliverNotifications} from "@/lib/notification-deliver";

const STATUSES = ["Processing", "Confirmed", "Dispatched", "Delivered", "Cancelled"];
const MESSAGES: Record<string, string> = {
  Confirmed: "Your order is confirmed.",
  Dispatched: "Your order is on its way.",
  Delivered: "Your order has been delivered. Enjoy!",
  Cancelled: "Your order was cancelled. Contact Ella if you have questions.",
};

export async function updateOrderStatus(f: FormData) {
  await requireAdmin();
  const id = uuid(f.get("order"));
  const status = String(f.get("status"));
  if (!STATUSES.includes(status)) throw Error("Unknown status");
  const rows = await db()`with o as (
      update ella.orders set status = ${status} where id = ${id}::uuid and status <> ${status} returning id, user_id)
    insert into ella.community_notifications (user_id, title, body, action_path)
    select user_id, ${"Order " + status.toLowerCase()}, ${MESSAGES[status] || "Your order was updated."}, '/customer/orders/' || id
    from o where ${status} <> 'Processing' returning id`;
  revalidatePath("/studio/orders");
  revalidatePath("/customer/orders/" + id);
  revalidatePath("/customer");
  try { await deliverNotifications(rows.map(r => String(r.id)), "Order " + status.toLowerCase()); } catch {}
}

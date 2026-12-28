import type { SendNotificationInput } from "@/core/ports/INotifier";

// Alamat penerima pada payload notifier, untuk asersi tes.
export function phoneOf(input: SendNotificationInput): string | undefined {
  return "phone" in input.recipient ? input.recipient.phone : undefined;
}

export function menaraIdOf(input: SendNotificationInput): string | undefined {
  return "menaraPegawaiId" in input.recipient ? input.recipient.menaraPegawaiId : undefined;
}

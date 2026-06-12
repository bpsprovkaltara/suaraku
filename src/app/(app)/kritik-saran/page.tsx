import { requireUser } from "@/application/auth/session";
import { FeedbackForm } from "./feedback-form";
import { FeedbackReview } from "./feedback-review";

export default async function KritikSaranPage() {
  const user = await requireUser();
  if (user.role === "SUPERADMIN") return <FeedbackReview />;
  return <FeedbackForm />;
}

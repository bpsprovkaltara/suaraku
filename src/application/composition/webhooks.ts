import { CreateWebhook } from "@/core/use-cases/webhooks/CreateWebhook";
import { DeleteWebhook } from "@/core/use-cases/webhooks/DeleteWebhook";
import { GetWebhook } from "@/core/use-cases/webhooks/GetWebhook";
import { ListWebhooks } from "@/core/use-cases/webhooks/ListWebhooks";
import { TestWebhook } from "@/core/use-cases/webhooks/TestWebhook";
import { UpdateWebhook } from "@/core/use-cases/webhooks/UpdateWebhook";
import { PrismaWebhookRepository } from "@/infrastructure/database/repositories/PrismaWebhookRepository";

const repo = () => new PrismaWebhookRepository();

export const resolveCreateWebhookUseCase = () => new CreateWebhook(repo());
export const resolveGetWebhookUseCase = () => new GetWebhook(repo());
export const resolveListWebhooksUseCase = () => new ListWebhooks(repo());
export const resolveUpdateWebhookUseCase = () => new UpdateWebhook(repo());
export const resolveDeleteWebhookUseCase = () => new DeleteWebhook(repo());
export const resolveTestWebhookUseCase = () => new TestWebhook(repo());

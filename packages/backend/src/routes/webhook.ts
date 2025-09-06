import { Router } from 'express'; import { webhookController } from '../controllers/webhookController'; const router = Router(); router.post('/ozon', webhookController.ozonWebhook); router.post('/wildberries', webhookController.wildberriesWebhook); router.post('/yandex-market', webhookController.yandexMarketWebhook); export default router;


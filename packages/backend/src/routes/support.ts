import express from 'express';
import { supportController } from '../controllers/supportController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = express.Router();

// Получение запросов функций
router.get('/features',
  authMiddleware.authenticate,
  supportController.getFeatureRequests
);

// Получение отчётов об ошибках
router.get('/bugs',
  authMiddleware.authenticate,
  supportController.getBugReports
);

// Получение статуса тикета
router.get('/tickets/:ticketNumber',
  authMiddleware.authenticate,
  supportController.getTicketStatus
);

// Создание нового тикета
router.post('/tickets',
  authMiddleware.authenticate,
  supportController.createTicket
);

// Получение всех тикетов пользователя
router.get('/tickets',
  authMiddleware.authenticate,
  supportController.getUserTickets
);

export default router; 
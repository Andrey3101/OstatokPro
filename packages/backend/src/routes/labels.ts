import { Router } from 'express';
import { labelController } from '../controllers/labelController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Все роуты для labels требуют аутентификации
router.use(authMiddleware.authenticate);

// Шаблоны этикеток
router.get('/templates', labelController.getTemplates);
router.post('/templates', authMiddleware.requireRole(['admin', 'manager']), labelController.createTemplate);
router.get('/templates/:id', labelController.getTemplateById);
router.put('/templates/:id', authMiddleware.requireRole(['admin', 'manager']), labelController.updateTemplate);
router.delete('/templates/:id', authMiddleware.requireRole(['admin']), labelController.deleteTemplate);

// Этикетки
router.get('/', labelController.getLabels);
router.post('/', labelController.createLabel);
router.get('/:id', labelController.getLabelById);
router.put('/:id', labelController.updateLabel);
router.delete('/:id', authMiddleware.requireRole(['admin', 'manager']), labelController.deleteLabel);

// Печать этикеток
router.post('/:id/print', labelController.printLabel);

// Печать этикетки товара
router.post('/print-product', labelController.printProductLabel);

// Принтеры
router.get('/printers', labelController.getPrinters);
router.post('/printers', authMiddleware.requireRole(['admin', 'manager']), labelController.createPrinter);
router.get('/printers/:id', labelController.getPrinterById);
router.put('/printers/:id', authMiddleware.requireRole(['admin', 'manager']), labelController.updatePrinter);
router.delete('/printers/:id', authMiddleware.requireRole(['admin']), labelController.deletePrinter);
router.post('/printers/:id/test', labelController.testPrinter);

// Сканеры
router.get('/scanners', labelController.getScanners);
router.post('/scanners', authMiddleware.requireRole(['admin', 'manager']), labelController.createScanner);
router.get('/scanners/:id', labelController.getScannerById);
router.put('/scanners/:id', authMiddleware.requireRole(['admin', 'manager']), labelController.updateScanner);
router.delete('/scanners/:id', authMiddleware.requireRole(['admin']), labelController.deleteScanner);
router.post('/scanners/:id/test', labelController.testScanner);

// Сессии сканирования
router.get('/scan-sessions', labelController.getScanSessions);
router.post('/scan-sessions', labelController.createScanSession);
router.get('/scan-sessions/:id', labelController.getScanSessionById);
router.put('/scan-sessions/:id', labelController.updateScanSession);
router.delete('/scan-sessions/:id', authMiddleware.requireRole(['admin', 'manager']), labelController.deleteScanSession);
router.post('/scan-sessions/:id/complete', labelController.completeScanSession);
router.post('/scan-sessions/:id/cancel', labelController.cancelScanSession);

// Обработка штрих-кодов
router.post('/process-barcode', labelController.processBarcode);
router.post('/validate-barcode', labelController.validateBarcode);

export default router; 
import express from 'express';
import {
  registrarConsentimento,
  consultarHistoricoConsentimento
} from '../controllers/lgpdController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/lgpd/consentimento:
 *   post:
 *     summary: Registra novo consentimento de LGPD/Termos de Uso
 *     tags: [LGPD e Governança]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Consentimento gravado
 *   get:
 *     summary: Retorna o histórico de consentimentos do usuário logado
 *     tags: [LGPD e Governança]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Histórico carregado
 */
router.post('/consentimento', verificarToken, registrarConsentimento);
router.get('/consentimento', verificarToken, consultarHistoricoConsentimento);

export default router;
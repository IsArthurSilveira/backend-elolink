import express from 'express';
import { obterIndicadoresGerais } from '../controllers/dashboardController.js';
import { tokenOpcional } from '../middlewares/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/dashboard:
 *   get:
 *     summary: Retorna os indicadores consolidados da plataforma e métricas do usuário logado
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Indicadores carregados com sucesso
 */
router.get('/', tokenOpcional, obterIndicadoresGerais);

export default router;
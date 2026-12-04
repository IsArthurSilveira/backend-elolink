import express from 'express';
import { salvarPlanoNegocio, obterPlanoNegocio } from '../controllers/planoNegocioController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/plano-negocio:
 *   post:
 *     summary: Salva ou atualiza o Plano de Negócio da startup logada
 *     tags: [Plano de Negócio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Plano salvo com sucesso
 */
router.post('/', verificarToken, salvarPlanoNegocio);

/**
 * @swagger
 * /api/plano-negocio/{startup_id}:
 *   get:
 *     summary: Obtém o Plano de Negócio de uma startup
 *     tags: [Plano de Negócio]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sucesso
 */
router.get('/:startup_id', verificarToken, obterPlanoNegocio);

export default router;  
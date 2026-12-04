import express from 'express';
import { enviarAvaliacaoBeta, listarAvaliacoesBeta } from '../controllers/avaliacaoBetaController.js';
import { verificarToken, exigirTipo } from '../middlewares/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/avaliacoes-beta:
 *   post:
 *     summary: Envia feedback sobre o uso da plataforma (Beta Test)
 *     tags: [Avaliações Beta]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Avaliação registrada
 *   get:
 *     summary: Lista todas as avaliações recebidas
 *     tags: [Avaliações Beta]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de avaliações
 */
router.post('/', verificarToken, enviarAvaliacaoBeta);
router.get('/', verificarToken, exigirTipo('admin'), listarAvaliacoesBeta);

export default router;  
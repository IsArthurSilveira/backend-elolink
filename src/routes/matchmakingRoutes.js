import express from 'express';
import {
  obterRecomendacoes,
  registrarInteresse,
  obterMatches
} from '../controllers/matchmakingController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/matchmaking/recomendacoes:
 *   get:
 *     summary: Lista recomendações ordenadas por Score de Compatibilidade
 *     tags: [Matchmaking]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de perfis recomendados com score calculado
 */
router.get('/recomendacoes', verificarToken, obterRecomendacoes);

/**
 * @swagger
 * /api/matchmaking/interesse:
 *   post:
 *     summary: Registra interesse em uma startup ou investidor (gera Match se recíproco)
 *     tags: [Matchmaking]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - startup_id
 *               - investidor_id
 *             properties:
 *               startup_id:
 *                 type: string
 *               investidor_id:
 *                 type: string
 *               acao:
 *                 type: string
 *                 enum: [curtiu, passou]
 *                 example: "curtiu"
 *     responses:
 *       201:
 *         description: Interesse registrado (retorna match=true se recíproco)
 */
router.post('/interesse', verificarToken, registrarInteresse);

/**
 * @swagger
 * /api/matchmaking/matches:
 *   get:
 *     summary: Lista todos os matches ativos do usuário autenticado
 *     tags: [Matchmaking]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de matches confirmados
 */
router.get('/matches', verificarToken, obterMatches);

export default router;
import express from 'express';
import { obterConversas, enviarMensagem, listarConversas } from '../controllers/conversaController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/threads', verificarToken, listarConversas);

/**
 * @swagger
 * /api/conversas:
 *   get:
 *     summary: Lista mensagens de uma conversa
 *     tags: [Conversas]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: conversa_id
 *         required: false
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Sucesso
 *       401:
 *         description: Token não fornecido ou inválido
 */
router.get('/', verificarToken, obterConversas);

/**
 * @swagger
 * /api/conversas/mensagem:
 *   post:
 *     summary: Envia uma mensagem em uma conversa
 *     tags: [Conversas]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - conversa_id
 *               - conteudo
 *             properties:
 *               conversa_id:
 *                 type: string
 *                 example: "uuid-da-conversa"
 *               conteudo:
 *                 type: string
 *                 example: "Olá, vamos agendar uma conversa!"
 *     responses:
 *       201:
 *         description: Mensagem enviada
 *       401:
 *         description: Token não fornecido ou inválido
 */
router.post('/mensagem', verificarToken, enviarMensagem);

export default router;
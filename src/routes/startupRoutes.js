import express from 'express';
import {
  obterStartups,
  obterStartupPorId,
  cadastrarStartup,
  deletarStartup
} from '../controllers/startupController.js';
import { verificarToken, exigirTipo } from '../middlewares/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/startups:
 *   get:
 *     summary: Lista todas as startups
 *     tags: [Startups]
 *     responses:
 *       200:
 *         description: Sucesso
 *   post:
 *     summary: Cadastra nova startup
 *     tags: [Startups]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - companyName
 *             properties:
 *               companyName:
 *                 type: string
 *                 example: "Adedonha.ia"
 *               stage:
 *                 type: string
 *                 example: "Semente (Seed)"
 *               targetAsk:
 *                 type: string
 *                 example: "R$ 1.5M"
 *               cidade:
 *                 type: string
 *                 example: "Recife"
 *               uf:
 *                 type: string
 *                 example: "PE"
 *               bio:
 *                 type: string
 *                 example: "Plataforma de automação de compras corporativas com IA."
 *     responses:
 *       201:
 *         description: Criado
 */
router.get('/', obterStartups);
router.post('/', verificarToken, exigirTipo('startup'), cadastrarStartup);

/**
 * @swagger
 * /api/startups/{id}:
 *   get:
 *     summary: Obtém detalhes de uma startup por ID
 *     tags: [Startups]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Sucesso
 *       404:
 *         description: Startup não encontrada
 *   delete:
 *     summary: Remove startup por ID
 *     tags: [Startups]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Sucesso
 */
router.get('/:id', obterStartupPorId);
router.delete('/:id', verificarToken, deletarStartup);

export default router;
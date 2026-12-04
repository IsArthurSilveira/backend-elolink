import express from 'express';
import { obterInvestidores, cadastrarInvestidor, deletarInvestidor } from '../controllers/investidorController.js';
import { verificarToken, exigirTipo } from '../middlewares/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/investidores:
 *   get:
 *     summary: Lista investidores públicos
 *     tags: [Investidores]
 *     responses:
 *       200:
 *         description: Sucesso
 *   post:
 *     summary: Cadastra novo investidor
 *     tags: [Investidores]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Lucas Mendes"
 *               email:
 *                 type: string
 *                 example: "lucas@portocapital.com"
 *               senha:
 *                 type: string
 *                 example: "123456"
 *               fundName:
 *                 type: string
 *                 example: "Porto Capital"
 *               faixa_minima:
 *                 type: number
 *                 example: 250000
 *               faixa_maxima:
 *                 type: number
 *                 example: 1000000
 *               cidade:
 *                 type: string
 *                 example: "Recife"
 *               uf:
 *                 type: string
 *                 example: "PE"
 *     responses:
 *       201:
 *         description: Criado
 */
router.get('/', obterInvestidores);
router.post('/', verificarToken, exigirTipo('investidor'), cadastrarInvestidor);

/**
 * @swagger
 * /api/investidores/{id}:
 *   delete:
 *     summary: Remove investidor por ID
 *     tags: [Investidores]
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
router.delete('/:id', verificarToken, deletarInvestidor);

export default router;
import express from 'express';
import {
  obterEventos,
  criarEvento,
  deletarEvento,
  registrarParticipacao,
  cancelarParticipacao
} from '../controllers/eventoController.js';
import { verificarToken, tokenOpcional, exigirTipo } from '../middlewares/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/eventos:
 *   get:
 *     summary: Lista eventos e editais
 *     tags: [Eventos]
 *     responses:
 *       200:
 *         description: Sucesso
 *   post:
 *     summary: Cria um novo evento (somente admin)
 *     tags: [Eventos]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - titulo
 *               - descricao
 *             properties:
 *               titulo:
 *                 type: string
 *                 example: "Demo Day Porto Digital 2026"
 *               descricao:
 *                 type: string
 *                 example: "Apresentação de pitches para investidores anjo."
 *               data_evento:
 *                 type: string
 *                 example: "2026-11-25T14:00:00Z"
 *               localizacao:
 *                 type: string
 *                 example: "Recife - PE"
 *               organizador:
 *                 type: string
 *                 example: "Porto Digital / EloLink"
 *     responses:
 *       201:
 *         description: Evento criado com sucesso
 */
router.get('/', tokenOpcional, obterEventos);
router.post('/', verificarToken, exigirTipo('admin'), criarEvento);
router.post('/:id/participacao', verificarToken, registrarParticipacao);
router.delete('/:id/participacao', verificarToken, cancelarParticipacao);

/**
 * @swagger
 * /api/eventos/{id}:
 *   delete:
 *     summary: Remove evento por ID (somente admin)
 *     tags: [Eventos]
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
 *         description: Evento removido com sucesso
 */
router.delete('/:id', verificarToken, exigirTipo('admin'), deletarEvento);

export default router;
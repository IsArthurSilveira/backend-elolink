import express from 'express';
import {
  listarPosts,
  obterPostPorId,
  criarPost,
  atualizarPost,
  deletarPost
} from '../controllers/postController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/posts:
 *   get:
 *     summary: Lista posts, opcionalmente filtrados pelo usuário
 *     tags: [Posts]
 *     parameters:
 *       - in: query
 *         name: usuario_id
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Lista de posts com dados do autor
 *   post:
 *     summary: Cria um post para o usuário autenticado
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [conteudo]
 *             properties:
 *               titulo:
 *                 type: string
 *                 maxLength: 150
 *                 example: "Novidade da NuvemFiscal"
 *               conteudo:
 *                 type: string
 *                 maxLength: 5000
 *                 example: "Lançamos uma nova integração para pequenas empresas."
 *               imagem_url:
 *                 type: string
 *                 format: uri
 *                 example: "https://example.com/imagem.jpg"
 *     responses:
 *       201:
 *         description: Post criado
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Token ausente ou inválido
 */
router.get('/', listarPosts);
router.post('/', verificarToken, criarPost);

/**
 * @swagger
 * /api/posts/{id}:
 *   get:
 *     summary: Busca um post pelo ID
 *     tags: [Posts]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Post encontrado
 *       404:
 *         description: Post não encontrado
 *   patch:
 *     summary: Atualiza um post próprio (ou qualquer post como admin)
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               titulo:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 150
 *               conteudo:
 *                 type: string
 *                 maxLength: 5000
 *               imagem_url:
 *                 type: string
 *                 nullable: true
 *                 format: uri
 *     responses:
 *       200:
 *         description: Post atualizado
 *       403:
 *         description: Sem permissão para editar
 *   delete:
 *     summary: Remove um post próprio (ou qualquer post como admin)
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Post removido
 *       403:
 *         description: Sem permissão para remover
 */
router.get('/:id', obterPostPorId);
router.patch('/:id', verificarToken, atualizarPost);
router.delete('/:id', verificarToken, deletarPost);

export default router;

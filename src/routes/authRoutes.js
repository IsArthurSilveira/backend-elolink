import express from 'express';
import { login, register, me, atualizarMe } from '../controllers/authController.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Cadastro de novo usuário (Startup ou Investidor)
 *     tags: [Autenticação]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nome
 *               - email
 *               - senha
 *               - tipo
 *             properties:
 *               nome:
 *                 type: string
 *                 example: "José da Silva"
 *               email:
 *                 type: string
 *                 example: "josesilva@senac.com"
 *               senha:
 *                 type: string
 *                 example: "123456"
 *               tipo:
 *                 type: string
 *                 enum: [startup, investidor]
 *                 example: "startup"
 *               nome_fantasia:
 *                 type: string
 *                 example: "OmniFlow AI"
 *     responses:
 *       201:
 *         description: Cadastro realizado com sucesso
 */
router.post('/register', register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Autenticação de usuário
 *     tags: [Autenticação]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - senha
 *             properties:
 *               email:
 *                 type: string
 *                 example: "admin@elolink.com"
 *               senha:
 *                 type: string
 *                 example: "admin123"
 *     responses:
 *       200:
 *         description: Login realizado com sucesso
 */
router.post('/login', login);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Retorna os dados do usuário autenticado
 *     tags: [Autenticação]
 *     responses:
 *       200:
 *         description: Dados do usuário logado
 */
router.get('/me', verificarToken, me);
router.patch('/me', verificarToken, atualizarMe);

export default router;
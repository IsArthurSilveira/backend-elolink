import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './docs/swagger.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import authRoutes from './routes/authRoutes.js';
import startupRoutes from './routes/startupRoutes.js';
import investidorRoutes from './routes/investidorRoutes.js';
import conversaRoutes from './routes/conversaRoutes.js';
import buscaRoutes from './routes/buscaRoutes.js';
import eventoRoutes from './routes/eventoRoutes.js';      
import usuarioRoutes from './routes/usuarioRoutes.js';  
import planoNegocioRoutes from './routes/planoNegocioRoutes.js'; 
import avaliacaoBetaRoutes from './routes/avaliacaoBetaRoutes.js'; 
import lgpdRoutes from './routes/lgpdRoutes.js';   
import matchmakingRoutes from './routes/matchmakingRoutes.js';
import postRoutes from './routes/postRoutes.js';

dotenv.config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET precisa estar configurado e ter pelo menos 32 caracteres.');
}

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origem não permitida pelo CORS.'));
  }
}));
app.use(express.json());
app.use('/doc', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/startups', startupRoutes);
app.use('/api/investidores', investidorRoutes);
app.use('/api/conversas', conversaRoutes);
app.use('/api/buscas', buscaRoutes);
app.use('/api/eventos', eventoRoutes);                  
app.use('/api/usuarios', usuarioRoutes);        
app.use('/api/matchmaking', matchmakingRoutes);  
app.use('/api/posts', postRoutes);
app.use('/api/plano-negocio', planoNegocioRoutes); 
app.use('/api/avaliacoes-beta', avaliacaoBetaRoutes); 
app.use('/api/lgpd', lgpdRoutes); 
app.get('/', (req, res) => {
  res.json({ mensagem: 'API EloLink completa e pronta!', swagger: '/doc' });
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(` Servidor rodando na porta ${PORT}`);
  console.log(` Swagger UI disponível em: http://localhost:${PORT}/doc`);
});
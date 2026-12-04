import request from 'supertest';
import express from 'express';
import authRoutes from '../src/routes/authRoutes.js';
import startupRoutes from '../src/routes/startupRoutes.js';
import investidorRoutes from '../src/routes/investidorRoutes.js';
import eventoRoutes from '../src/routes/eventoRoutes.js';
import dashboardRoutes from '../src/routes/dashboardRoutes.js';

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/startups', startupRoutes);
app.use('/api/investidores', investidorRoutes);
app.use('/api/eventos', eventoRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/', (req, res) => {
  res.json({ mensagem: 'API completa e pronta!' });
});

describe('Suíte de Testes da API EloLink', () => {
  // 1. Teste do Endpoint Base
  it('GET / -> Deve retornar mensagem de API pronta', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toEqual(200);
    expect(res.body.mensagem).toContain('EloLink');
  });

  // 2. Teste de Leitura de Eventos
  it('GET /api/eventos -> Deve listar eventos da plataforma', async () => {
    const res = await request(app).get('/api/eventos');
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  // 3. Teste do Dashboard Consolidado
  it('GET /api/dashboard -> Deve retornar os indicadores consolidados', async () => {
    const res = await request(app).get('/api/dashboard');
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('plataforma');
    expect(res.body.plataforma).toHaveProperty('total_startups');
  });

  // 4. Teste de Validação no Login 
  it('POST /api/auth/login sem payload -> Deve retornar erro 400', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.statusCode).toEqual(400);
    expect(res.body).toHaveProperty('mensagem');
  });

  // 5. Teste de Proteção de Rota sem Token JWT
  it('POST /api/eventos sem token -> Deve barrar com status 401', async () => {
    const res = await request(app)
      .post('/api/eventos')
      .send({ titulo: 'Evento Invasor', descricao: 'Sem token' });
    expect(res.statusCode).toEqual(401);
  });
});
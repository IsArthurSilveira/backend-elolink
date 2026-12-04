import { jest } from '@jest/globals';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';

const supabase = {
  from: jest.fn()
};

jest.unstable_mockModule('../src/config/supabase.js', () => ({ supabase }));

const { default: postRoutes } = await import('../src/routes/postRoutes.js');

const app = express();
app.use(express.json());
app.use('/api/posts', postRoutes);

const jwtSecret = 'test-secret-with-at-least-thirty-two-characters';
process.env.JWT_SECRET = jwtSecret;

function tokenFor(user) {
  return jwt.sign(user, jwtSecret);
}

describe('Rotas de posts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lista posts sem exigir autenticação', async () => {
    const posts = [{ id: 'post-id', conteudo: 'Post público' }];
    const query = {
      select: jest.fn(() => query),
      order: jest.fn(() => query),
      then: (resolve, reject) => Promise.resolve({ data: posts, error: null }).then(resolve, reject)
    };
    supabase.from.mockReturnValue(query);

    const response = await request(app).get('/api/posts');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(posts);
    expect(supabase.from).toHaveBeenCalledWith('posts');
  });

  it('exige autenticação para criar um post', async () => {
    const response = await request(app)
      .post('/api/posts')
      .send({ conteudo: 'Post de teste' });

    expect(response.status).toBe(401);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it('rejeita conteúdo vazio sem consultar o banco', async () => {
    const response = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${tokenFor({ id: 'user-id', tipo: 'startup' })}`)
      .send({ conteudo: '   ' });

    expect(response.status).toBe(400);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it('cria um post vinculado ao usuário autenticado', async () => {
    const post = {
      id: 'post-id',
      usuario_id: '10000000-0000-4000-8000-000000000001',
      titulo: 'Atualização',
      conteudo: 'Notícia da startup'
    };
    const query = {
      insert: jest.fn(() => query),
      select: jest.fn(() => query),
      single: jest.fn(async () => ({ data: post, error: null }))
    };
    supabase.from.mockReturnValue(query);

    const response = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${tokenFor({
        id: post.usuario_id,
        tipo: 'startup'
      })}`)
      .send({ titulo: ' Atualização ', conteudo: ' Notícia da startup ' });

    expect(response.status).toBe(201);
    expect(supabase.from).toHaveBeenCalledWith('posts');
    expect(query.insert).toHaveBeenCalledWith([{
      usuario_id: post.usuario_id,
      titulo: 'Atualização',
      conteudo: 'Notícia da startup',
      imagem_url: null
    }]);
    expect(response.body.data).toEqual(post);
  });

  it('impede que um usuário edite o post de outra pessoa', async () => {
    const query = {
      select: jest.fn(() => query),
      eq: jest.fn(() => query),
      maybeSingle: jest.fn(async () => ({
        data: {
          id: '20000000-0000-4000-8000-000000000001',
          usuario_id: '10000000-0000-4000-8000-000000000001'
        },
        error: null
      }))
    };
    supabase.from.mockReturnValue(query);

    const response = await request(app)
      .patch('/api/posts/20000000-0000-4000-8000-000000000001')
      .set('Authorization', `Bearer ${tokenFor({
        id: '10000000-0000-4000-8000-000000000002',
        tipo: 'investidor'
      })}`)
      .send({ conteudo: 'Tentativa de alteração' });

    expect(response.status).toBe(403);
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });
});

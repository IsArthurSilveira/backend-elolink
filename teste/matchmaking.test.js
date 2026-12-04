import { jest } from '@jest/globals';

const supabase = {
  from: jest.fn(),
  rpc: jest.fn()
};

jest.unstable_mockModule('../src/config/supabase.js', () => ({ supabase }));

const { registrarInteresse } = await import('../src/controllers/matchmakingController.js');

function createQuery(result) {
  const query = {
    select: jest.fn(() => query),
    eq: jest.fn(() => query),
    maybeSingle: jest.fn(async () => result)
  };
  return query;
}

function createRequestResponse(rpcResult) {
  const startupProfile = {
    investimento_pretendido: 100000,
    estagio: 'Seed',
    cidade: 'Recife',
    uf: 'PE',
    startup_segmentos: []
  };
  const investorProfile = {
    faixa_minima: 50000,
    faixa_maxima: 200000,
    tese_investimento: 'Seed',
    cidade: 'Recife',
    uf: 'PE',
    investidor_segmentos: []
  };
  const queryResults = {
    startups: [
      { data: { id: 'startup-profile-id' }, error: null },
      { data: startupProfile, error: null }
    ],
    investidores: [
      { data: { id: 'investor-profile-id', perfil_publico: true }, error: null },
      { data: investorProfile, error: null }
    ]
  };

  supabase.from.mockImplementation((table) => createQuery(queryResults[table].shift()));
  supabase.rpc.mockResolvedValue(rpcResult);

  const response = {
    status: jest.fn(() => response),
    json: jest.fn(() => response)
  };
  const request = {
    usuario: { id: 'startup-user-id', tipo: 'startup' },
    body: {
      startup_id: 'startup-profile-id',
      investidor_id: 'investor-profile-id',
      acao: 'curtiu'
    }
  };

  return { request, response };
}

describe('registrarInteresse', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a mutual match and returns the atomic operation result', async () => {
    const result = {
      match: true,
      match_id: 'match-id',
      conversation_id: 'conversation-id'
    };
    const { request, response } = createRequestResponse({ data: result, error: null });

    await registrarInteresse(request, response);

    expect(supabase.rpc).toHaveBeenCalledWith('registrar_interesse_atomico', {
      p_startup_id: 'startup-profile-id',
      p_investidor_id: 'investor-profile-id',
      p_origem: 'startup',
      p_acao: 'curtiu',
      p_score: 80
    });
    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      match: true,
      detalhes: result
    }));
  });

  it('does not report a match after only one user expresses interest', async () => {
    const result = {
      match: false,
      interest_id: 'interest-id'
    };
    const { request, response } = createRequestResponse({ data: result, error: null });

    await registrarInteresse(request, response);

    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      match: false,
      detalhes: result
    }));
  });

  it('reports the required migrations when the atomic RPC is missing', async () => {
    const { request, response } = createRequestResponse({
      data: null,
      error: { code: 'PGRST202', message: 'function not found' }
    });

    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    await registrarInteresse(request, response);
    consoleError.mockRestore();

    expect(response.status).toHaveBeenCalledWith(503);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      mensagem: expect.stringContaining('002_atomic_matchmaking.sql')
    }));
  });
});

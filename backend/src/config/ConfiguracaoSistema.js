/**
 * Lab05 - 2.1 Gerenciamento centralizado das configurações
 * Padrão GoF: SINGLETON
 *
 * Garante uma única instância compartilhada por todos os módulos (ProfessorDAO,
 * TransacaoDAO, VantagemController, fábricas de documentos...). Os valores ficam em
 * cache na memória e são persistidos na tabela "configuracoes".
 */

// Metadados de cada parâmetro: valor padrão e faixa válida (inteiros)
const DEFINICOES = {
  creditoSemestralProfessor: { padrao: 1000, min: 1, max: 100000, descricao: 'Moedas creditadas ao professor a cada semestre' },
  validadeCupomDias: { padrao: 30, min: 1, max: 365, descricao: 'Prazo de validade (dias) dos cupons gerados no resgate' },
  percentualMaximoBeneficio: { padrao: 50, min: 1, max: 100, descricao: 'Percentual máximo de desconto permitido em uma vantagem' },
  valorMinimoEnvio: { padrao: 1, min: 1, max: 100000, descricao: 'Quantidade mínima de moedas por envio do professor' },
  valorMaximoEnvio: { padrao: 1000, min: 1, max: 100000, descricao: 'Quantidade máxima de moedas por envio do professor' }
};

class ErroConfiguracao extends Error {
  constructor(msg, status = 400) { super(msg); this.status = status; }
}

class ConfiguracaoSistema {
  static #instancia = null;   // a única instância
  static #criando = false;    // impede "new" fora de getInstancia()

  #valores = {};
  #carregada = false;

  constructor() {
    if (!ConfiguracaoSistema.#criando) {
      throw new Error('Use ConfiguracaoSistema.getInstancia() — o construtor é privado (Singleton).');
    }
    for (const [chave, def] of Object.entries(DEFINICOES)) this.#valores[chave] = def.padrao;
  }

  /** Ponto global de acesso. Inicialização preguiçosa (lazy). */
  static getInstancia() {
    if (!ConfiguracaoSistema.#instancia) {
      ConfiguracaoSistema.#criando = true;
      ConfiguracaoSistema.#instancia = new ConfiguracaoSistema();
      ConfiguracaoSistema.#criando = false;
    }
    return ConfiguracaoSistema.#instancia;
  }

  /** Carrega do banco (chamado uma vez no start do servidor). Valores ausentes recebem o padrão. */
  async carregar() {
    const { Configuracao } = require('../models');
    try {
      const linhas = await Configuracao.findAll();
      for (const l of linhas) {
        if (DEFINICOES[l.chave]) this.#valores[l.chave] = Number(l.valor);
      }
      for (const chave of Object.keys(DEFINICOES)) {
        if (!linhas.find(l => l.chave === chave)) {
          await Configuracao.create({ chave, valor: String(this.#valores[chave]) });
        }
      }
    } catch (err) {
      console.error('⚠️ Falha ao carregar configurações; usando valores padrão.', err.message);
    }
    this.#carregada = true;
    return this;
  }

  obter(chave) {
    if (!(chave in DEFINICOES)) throw new ErroConfiguracao(`Configuração desconhecida: ${chave}`, 404);
    return this.#valores[chave];
  }

  listar() {
    return Object.entries(DEFINICOES).map(([chave, def]) => ({
      chave, valor: this.#valores[chave], padrao: def.padrao, min: def.min, max: def.max, descricao: def.descricao
    }));
  }

  /** Atualiza uma configuração (validação + persistência + cache). Permissão é checada na rota (ADMIN). */
  async atualizar(chave, valor) {
    const def = DEFINICOES[chave];
    if (!def) throw new ErroConfiguracao(`Configuração desconhecida: ${chave}`, 404);
    const n = Number(valor);
    if (!Number.isInteger(n) || n < def.min || n > def.max) {
      throw new ErroConfiguracao(`Valor inválido para ${chave}: informe um inteiro entre ${def.min} e ${def.max}.`);
    }
    if (chave === 'valorMinimoEnvio' && n > this.#valores.valorMaximoEnvio) throw new ErroConfiguracao('O envio mínimo não pode ser maior que o máximo.');
    if (chave === 'valorMaximoEnvio' && n < this.#valores.valorMinimoEnvio) throw new ErroConfiguracao('O envio máximo não pode ser menor que o mínimo.');

    const { Configuracao } = require('../models');
    await Configuracao.upsert({ chave, valor: String(n) }); // se falhar, o cache não é alterado
    this.#valores[chave] = n;
    return this.listar().find(c => c.chave === chave);
  }

  get carregada() { return this.#carregada; }
}

module.exports = ConfiguracaoSistema;
module.exports.ErroConfiguracao = ErroConfiguracao;
module.exports.DEFINICOES = DEFINICOES;

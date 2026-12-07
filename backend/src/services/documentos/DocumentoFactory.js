/**
 * Lab05 - 2.4 Emissão de cupons e comprovantes de resgate
 * Padrão GoF: FACTORY METHOD
 *
 *  Produto abstrato .......... DocumentoResgate
 *  Produtos concretos ........ CupomRestaurante, ComprovanteMensalidade, VoucherProduto
 *  Criador abstrato .......... CriadorDocumento   (factory method: criarDocumento())
 *  Criadores concretos ....... CriadorCupomRestaurante, CriadorComprovanteMensalidade, CriadorVoucherProduto
 *  Registro categoria→criador  DocumentoFactory   (sem if/switch)
 */
const crypto = require('crypto');
const ConfiguracaoSistema = require('../../config/ConfiguracaoSistema');

class CategoriaDesconhecidaError extends Error {
  constructor(categoria) { super(`Não há documento de resgate para a categoria "${categoria}".`); this.status = 400; }
}

// ---------------------------------------------------------------- Produtos
class DocumentoResgate {
  constructor({ resgate, aluno, vantagem }) {
    if (new.target === DocumentoResgate) throw new Error('DocumentoResgate é abstrato.');
    this.resgate = resgate;
    this.aluno = aluno;
    this.vantagem = vantagem;
    this.codigo = null;
    this.validade = null;
    this.dados = {};
  }

  // ---- operações comuns a todos os documentos
  gerarCodigo() {
    this.codigo = `${this.prefixo()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    return this.codigo;
  }

  definirValidade() {
    const dias = ConfiguracaoSistema.getInstancia().obter('validadeCupomDias');
    this.validade = new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
  }

  identificacao() {
    return {
      id_resgate: this.resgate.id_transacao,
      aluno: this.aluno.nome,
      vantagem: this.vantagem.nome,
      empresa: this.vantagem.empresa?.nome,
      custo_moedas: this.vantagem.custo_moedas
    };
  }

  validar() {
    if (!this.codigo) throw new Error('Documento sem código.');
    for (const campo of this.camposObrigatorios()) {
      if (this.dados[campo] === undefined || this.dados[campo] === null || this.dados[campo] === '') {
        throw new Error(`Documento ${this.tipo()} sem o campo obrigatório "${campo}".`);
      }
    }
  }

  paraJSON() {
    return { tipo: this.tipo(), titulo: this.titulo(), codigo: this.codigo, validade: this.validade, ...this.identificacao(), ...this.dados };
  }

  paraEmail() {
    const linhas = Object.entries(this.rotulos())
      .map(([campo, rotulo]) => `<li><b>${rotulo}:</b> ${this.dados[campo]}</li>`).join('');
    return {
      assunto: `${this.titulo()}: ${this.vantagem.nome}`,
      html: `<p>Olá, <b>${this.aluno.nome}</b>!</p>
             <p>Você resgatou <b>${this.vantagem.nome}</b> da empresa <b>${this.vantagem.empresa?.nome}</b> por ${this.vantagem.custo_moedas} moedas.</p>
             <h3>${this.titulo()}</h3>
             <ul>${linhas}</ul>
             <p>Código de resgate:</p>
             <h2 style="letter-spacing:3px">${this.codigo}</h2>
             <p>Válido até <b>${this.validade.toLocaleDateString('pt-BR')}</b>.</p>`
    };
  }

  // ---- ganchos que cada documento concreto implementa
  tipo() { throw new Error('abstrato'); }
  titulo() { throw new Error('abstrato'); }
  prefixo() { return 'ME'; }
  preencher() { throw new Error('abstrato'); }
  camposObrigatorios() { return []; }
  rotulos() { return {}; }
}

class CupomRestaurante extends DocumentoResgate {
  tipo() { return 'CUPOM_RESTAURANTE'; }
  titulo() { return 'Cupom de desconto em restaurante'; }
  prefixo() { return 'RST'; }
  preencher() {
    const { percentual_desconto, valor_beneficio } = this.vantagem;
    this.dados.desconto = percentual_desconto ? `${percentual_desconto}%` : `R$ ${Number(valor_beneficio || 0).toFixed(2)}`;
    this.dados.estabelecimento = this.vantagem.empresa?.nome;
    this.dados.instrucoes = 'Apresente este cupom ao caixa antes do pagamento. Uso único.';
  }
  camposObrigatorios() { return ['desconto', 'estabelecimento']; }
  rotulos() { return { desconto: 'Desconto', estabelecimento: 'Estabelecimento', instrucoes: 'Como usar' }; }
}

class ComprovanteMensalidade extends DocumentoResgate {
  tipo() { return 'COMPROVANTE_MENSALIDADE'; }
  titulo() { return 'Comprovante de desconto em mensalidade'; }
  prefixo() { return 'MEN'; }
  preencher() {
    this.dados.valor_beneficio = `R$ ${Number(this.vantagem.valor_beneficio || 0).toFixed(2)}`;
    this.dados.aluno_nome = this.aluno.nome;
    this.dados.aluno_cpf = this.aluno.cpf;
    this.dados.curso = this.aluno.curso;
  }
  camposObrigatorios() { return ['valor_beneficio', 'aluno_nome', 'aluno_cpf']; }
  rotulos() { return { valor_beneficio: 'Valor do benefício', aluno_nome: 'Aluno', aluno_cpf: 'CPF', curso: 'Curso' }; }
}

class VoucherProduto extends DocumentoResgate {
  tipo() { return 'VOUCHER_PRODUTO'; }
  titulo() { return 'Voucher de retirada de produto'; }
  prefixo() { return 'VCH'; }
  preencher() {
    this.dados.produto = this.vantagem.nome;
    this.dados.descricao = this.vantagem.descricao;
    this.dados.retirada = `Retirar na empresa ${this.vantagem.empresa?.nome} apresentando documento com foto.`;
  }
  camposObrigatorios() { return ['produto', 'retirada']; }
  rotulos() { return { produto: 'Produto', descricao: 'Descrição', retirada: 'Retirada' }; }
}

// ---------------------------------------------------------------- Criadores
class CriadorDocumento {
  /** Factory Method: cada subclasse decide qual DocumentoResgate instanciar. */
  criarDocumento(_contexto) { throw new Error('abstrato'); }

  /** Algoritmo comum de emissão, independente do tipo concreto. */
  emitir(contexto) {
    const doc = this.criarDocumento(contexto);
    doc.gerarCodigo();
    doc.preencher();
    doc.definirValidade();
    doc.validar();
    return doc;
  }
}

class CriadorCupomRestaurante extends CriadorDocumento {
  criarDocumento(ctx) { return new CupomRestaurante(ctx); }
}
class CriadorComprovanteMensalidade extends CriadorDocumento {
  criarDocumento(ctx) { return new ComprovanteMensalidade(ctx); }
}
class CriadorVoucherProduto extends CriadorDocumento {
  criarDocumento(ctx) { return new VoucherProduto(ctx); }
}

// ---------------------------------------------------------------- Registro (sem condicionais)
const criadores = new Map([
  ['RESTAURANTE', new CriadorCupomRestaurante()],
  ['MENSALIDADE', new CriadorComprovanteMensalidade()],
  ['PRODUTO', new CriadorVoucherProduto()]
]);

const DocumentoFactory = {
  para(categoria) {
    const criador = criadores.get(categoria);
    if (!criador) throw new CategoriaDesconhecidaError(categoria);
    return criador;
  },
  /** Nova categoria = registrar um novo criador; nenhuma classe existente muda. */
  registrar(categoria, criador) { criadores.set(categoria, criador); },
  categorias() { return [...criadores.keys()]; }
};

module.exports = {
  DocumentoFactory, CriadorDocumento, DocumentoResgate,
  CupomRestaurante, ComprovanteMensalidade, VoucherProduto,
  CriadorCupomRestaurante, CriadorComprovanteMensalidade, CriadorVoucherProduto,
  CategoriaDesconhecidaError
};

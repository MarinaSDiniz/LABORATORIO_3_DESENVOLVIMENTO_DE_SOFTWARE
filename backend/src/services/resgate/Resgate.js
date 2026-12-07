/**
 * Lab05 - 2.3 Controle do ciclo de vida dos resgates
 * Padrão GoF: STATE
 *
 *  Contexto ........... Resgate (envolve a Transacao do tipo RESGATE)
 *  Estado abstrato .... EstadoResgate  - por padrão TODA operação é inválida
 *  Estados concretos .. Solicitado, AguardandoUtilizacao, Confirmado, Cancelado, Expirado
 *
 * Cada estado sobrescreve apenas as transições que permite. Estados finais não
 * sobrescrevem nada, logo "Confirmado -> Solicitado" é impossível por construção.
 */
const { Aluno } = require('../../models');
const { DocumentoFactory } = require('../documentos/DocumentoFactory');

class TransicaoInvalidaError extends Error {
  constructor(estado, operacao) {
    super(`Operação "${operacao}" não é permitida para um resgate ${estado.rotulo().toLowerCase()}.`);
    this.status = 409;
  }
}

// ---------------------------------------------------------------- Estado abstrato
class EstadoResgate {
  nome() { throw new Error('abstrato'); }
  rotulo() { throw new Error('abstrato'); }
  ehFinal() { return false; }
  async emitirCupom(_r, _ctx, _t) { throw new TransicaoInvalidaError(this, 'emitir cupom'); }
  async confirmar(_r, _id_empresa, _t) { throw new TransicaoInvalidaError(this, 'confirmar'); }
  async cancelar(_r, _motivo, _t) { throw new TransicaoInvalidaError(this, 'cancelar'); }
  async expirar(_r, _t) { throw new TransicaoInvalidaError(this, 'expirar'); }
}

// Ação comum de cancelamento: estorno das moedas ao aluno
async function estornar(resgate, motivo, t) {
  const aluno = await Aluno.findByPk(resgate.transacao.id_aluno, { transaction: t });
  aluno.saldo_moedas += resgate.transacao.valor;
  await aluno.save({ transaction: t });
  resgate.notificar(aluno, 'Resgate cancelado',
    `<p>Seu resgate <b>${resgate.transacao.motivo}</b> foi cancelado (${motivo}).</p>
     <p>${resgate.transacao.valor} moedas foram devolvidas. Saldo atual: <b>${aluno.saldo_moedas}</b>.</p>`);
}

// ---------------------------------------------------------------- Estados concretos
class EstadoSolicitado extends EstadoResgate {
  nome() { return 'SOLICITADO'; }
  rotulo() { return 'Solicitado'; }

  async emitirCupom(r, { aluno, vantagem }, t) {
    // Factory Method (2.4): o tipo de documento depende da categoria da vantagem
    const documento = DocumentoFactory.para(vantagem.categoria).emitir({ resgate: r.transacao, aluno, vantagem });
    Object.assign(r.transacao, {
      codigo_cupom: documento.codigo,
      tipo_documento: documento.tipo(),
      documento: JSON.stringify(documento.paraJSON()),
      data_expiracao: documento.validade
    });
    r.documento = documento;
    await r.mudarPara(new EstadoAguardandoUtilizacao(), t);
    return documento;
  }

  async cancelar(r, motivo, t) {
    await estornar(r, motivo, t);
    await r.mudarPara(new EstadoCancelado(), t);
  }
}

class EstadoAguardandoUtilizacao extends EstadoResgate {
  nome() { return 'AGUARDANDO_UTILIZACAO'; }
  rotulo() { return 'Aguardando utilização'; }

  async confirmar(r, id_empresa, t) {
    if (r.transacao.id_empresa !== id_empresa) throw Object.assign(new Error('Cupom não pertence a esta empresa.'), { status: 404 });
    if (r.venceu()) throw Object.assign(new Error('Este cupom está expirado.'), { status: 409 });
    r.transacao.cupom_utilizado = true;
    r.transacao.data_utilizacao = new Date();
    await r.mudarPara(new EstadoConfirmado(), t);
    const aluno = await Aluno.findByPk(r.transacao.id_aluno, { transaction: t });
    r.notificar(aluno, 'Cupom utilizado', `<p>O cupom <b>${r.transacao.codigo_cupom}</b> (${r.transacao.motivo}) foi utilizado com sucesso.</p>`);
  }

  async cancelar(r, motivo, t) {
    await estornar(r, motivo, t);
    await r.mudarPara(new EstadoCancelado(), t);
  }

  async expirar(r, t) {
    if (!r.venceu()) throw new TransicaoInvalidaError(this, 'expirar antes do prazo');
    await r.mudarPara(new EstadoExpirado(), t);
    const aluno = await Aluno.findByPk(r.transacao.id_aluno, { transaction: t });
    r.notificar(aluno, 'Cupom expirado', `<p>O cupom <b>${r.transacao.codigo_cupom}</b> (${r.transacao.motivo}) expirou sem ser utilizado.</p>`);
  }
}

class EstadoFinal extends EstadoResgate { ehFinal() { return true; } }
class EstadoConfirmado extends EstadoFinal { nome() { return 'CONFIRMADO'; } rotulo() { return 'Confirmado'; } }
class EstadoCancelado extends EstadoFinal { nome() { return 'CANCELADO'; } rotulo() { return 'Cancelado'; } }
class EstadoExpirado extends EstadoFinal { nome() { return 'EXPIRADO'; } rotulo() { return 'Expirado'; } }

const ESTADOS = {
  SOLICITADO: EstadoSolicitado,
  AGUARDANDO_UTILIZACAO: EstadoAguardandoUtilizacao,
  CONFIRMADO: EstadoConfirmado,
  CANCELADO: EstadoCancelado,
  EXPIRADO: EstadoExpirado
};

// ---------------------------------------------------------------- Contexto
class Resgate {
  constructor(transacao) {
    this.transacao = transacao;
    const Classe = ESTADOS[transacao.status || 'SOLICITADO'];
    this.estado = new Classe();
    this.notificacoes = []; // enviadas pelo controller após o commit
    this.documento = null;
  }

  venceu() { return this.transacao.data_expiracao && new Date() > new Date(this.transacao.data_expiracao); }

  async mudarPara(novoEstado, t) {
    this.estado = novoEstado;
    this.transacao.status = novoEstado.nome();
    await this.transacao.save({ transaction: t });
  }

  notificar(aluno, assunto, html) {
    this.notificacoes.push({ para: aluno.email, id_usuario: aluno.id_usuario, assunto, html });
  }

  // Delegação ao estado atual - o contexto não tem nenhum if de status
  emitirCupom(ctx, t) { return this.estado.emitirCupom(this, ctx, t); }
  confirmar(id_empresa, t) { return this.estado.confirmar(this, id_empresa, t); }
  cancelar(motivo, t) { return this.estado.cancelar(this, motivo, t); }
  expirar(t) { return this.estado.expirar(this, t); }
}

module.exports = { Resgate, EstadoResgate, ESTADOS, TransicaoInvalidaError };

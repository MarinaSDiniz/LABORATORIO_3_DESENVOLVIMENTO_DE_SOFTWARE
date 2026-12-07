const { Op } = require('sequelize');
const { sequelize, Transacao, Aluno, Professor, Vantagem, EmpresaParceira } = require('../models');
const ProfessorDAO = require('./ProfessorDAO');
const ConfiguracaoSistema = require('../config/ConfiguracaoSistema');
const { Resgate } = require('../services/resgate/Resgate');

class ErroNegocio extends Error {
  constructor(msg, status = 400) { super(msg); this.status = status; }
}

const config = () => ConfiguracaoSistema.getInstancia(); // Singleton (2.1)

class TransacaoDAO {
  // US05 - professor envia moedas para aluno
  async enviarMoedas(id_professor, id_aluno, valor, motivo) {
    const min = config().obter('valorMinimoEnvio');
    const max = config().obter('valorMaximoEnvio');
    if (valor < min || valor > max) throw new ErroNegocio(`O envio deve ser entre ${min} e ${max} moedas.`);

    return sequelize.transaction(async (t) => {
      const professor = await Professor.findByPk(id_professor, { transaction: t });
      if (!professor) throw new ErroNegocio('Professor não encontrado.', 404);
      await ProfessorDAO.garantirCreditoSemestral(professor, t);

      const aluno = await Aluno.findByPk(id_aluno, { transaction: t });
      if (!aluno) throw new ErroNegocio('Aluno não encontrado.', 404);
      if (aluno.id_instituicao !== professor.id_instituicao) {
        throw new ErroNegocio('O aluno não pertence à sua instituição de ensino.');
      }
      if (professor.saldo_moedas < valor) {
        throw new ErroNegocio(`Saldo insuficiente. Você possui ${professor.saldo_moedas} moedas.`);
      }

      professor.saldo_moedas -= valor;
      aluno.saldo_moedas += valor;
      await professor.save({ transaction: t });
      await aluno.save({ transaction: t });

      const transacao = await Transacao.create({ tipo: 'ENVIO', valor, motivo, id_aluno, id_professor }, { transaction: t });
      return { transacao, professor, aluno };
    });
  }

  // US03 - aluno troca moedas por vantagem.
  // Cria o resgate em SOLICITADO e delega ao State a emissão do documento (Factory Method).
  async resgatarVantagem(id_aluno, id_vantagem) {
    return sequelize.transaction(async (t) => {
      const aluno = await Aluno.findByPk(id_aluno, { transaction: t });
      if (!aluno) throw new ErroNegocio('Aluno não encontrado.', 404);

      const vantagem = await Vantagem.findByPk(id_vantagem, {
        include: [{ model: EmpresaParceira, as: 'empresa' }], transaction: t
      });
      if (!vantagem || !vantagem.ativa) throw new ErroNegocio('Vantagem não encontrada ou indisponível.', 404);
      if (aluno.saldo_moedas < vantagem.custo_moedas) {
        throw new ErroNegocio(`Saldo insuficiente. Você possui ${aluno.saldo_moedas} e a vantagem custa ${vantagem.custo_moedas} moedas.`);
      }

      aluno.saldo_moedas -= vantagem.custo_moedas;
      await aluno.save({ transaction: t });

      const transacao = await Transacao.create({
        tipo: 'RESGATE',
        status: 'SOLICITADO',
        valor: vantagem.custo_moedas,
        motivo: `Resgate: ${vantagem.nome}`,
        id_aluno,
        id_vantagem: vantagem.id_vantagem,
        id_empresa: vantagem.id_empresa
      }, { transaction: t });

      const resgate = new Resgate(transacao);
      const documento = await resgate.emitirCupom({ aluno, vantagem }, t); // SOLICITADO -> AGUARDANDO_UTILIZACAO

      return { transacao, aluno, vantagem, documento, resgate };
    });
  }

  extratoAluno(id_aluno) {
    return Transacao.findAll({
      where: { id_aluno },
      include: [
        { model: Professor, as: 'professor', attributes: ['id_professor', 'nome'] },
        { model: Vantagem, as: 'vantagem', attributes: ['id_vantagem', 'nome', 'foto', 'categoria'] },
        { model: EmpresaParceira, as: 'empresa', attributes: ['id_empresa', 'nome'] }
      ],
      order: [['createdAt', 'DESC']]
    });
  }

  extratoProfessor(id_professor) {
    return Transacao.findAll({
      where: { id_professor, tipo: 'ENVIO' },
      include: [{ model: Aluno, as: 'aluno', attributes: ['id_aluno', 'nome', 'curso'] }],
      order: [['createdAt', 'DESC']]
    });
  }

  resgatesEmpresa(id_empresa) {
    return Transacao.findAll({
      where: { id_empresa, tipo: 'RESGATE' },
      include: [
        { model: Aluno, as: 'aluno', attributes: ['id_aluno', 'nome', 'email'] },
        { model: Vantagem, as: 'vantagem', attributes: ['id_vantagem', 'nome', 'categoria'] }
      ],
      order: [['createdAt', 'DESC']]
    });
  }

  // US08 - empresa confere o código do cupom presencialmente (AGUARDANDO_UTILIZACAO -> CONFIRMADO)
  async validarCupom(id_empresa, codigo) {
    const transacao = await Transacao.findOne({
      where: { codigo_cupom: String(codigo).trim().toUpperCase(), id_empresa, tipo: 'RESGATE' },
      include: [
        { model: Aluno, as: 'aluno', attributes: ['nome', 'email'] },
        { model: Vantagem, as: 'vantagem', attributes: ['nome'] }
      ]
    });
    if (!transacao) throw new ErroNegocio('Cupom não encontrado para esta empresa.', 404);

    const resgate = new Resgate(transacao);
    // Se o prazo já venceu, registra a expiração antes de recusar
    if (transacao.status === 'AGUARDANDO_UTILIZACAO' && resgate.venceu()) {
      await sequelize.transaction(t => resgate.expirar(t));
      const err = new ErroNegocio('Este cupom está expirado.', 409);
      err.notificacoes = resgate.notificacoes;
      throw err;
    }
    await sequelize.transaction(t => resgate.confirmar(id_empresa, t));
    return { transacao, resgate };
  }

  // Cancelamento pelo aluno dono ou pela empresa da vantagem (estorna moedas)
  async cancelarResgate(id_transacao, { id_aluno, id_empresa }, motivo) {
    const where = { id_transacao, tipo: 'RESGATE' };
    if (id_aluno) where.id_aluno = id_aluno;
    if (id_empresa) where.id_empresa = id_empresa;
    const transacao = await Transacao.findOne({ where });
    if (!transacao) throw new ErroNegocio('Resgate não encontrado.', 404);
    const resgate = new Resgate(transacao);
    await sequelize.transaction(t => resgate.cancelar(motivo, t));
    return { transacao, resgate };
  }

  // Rotina periódica: AGUARDANDO_UTILIZACAO com prazo vencido -> EXPIRADO
  async expirarVencidos() {
    const vencidos = await Transacao.findAll({
      where: { tipo: 'RESGATE', status: 'AGUARDANDO_UTILIZACAO', data_expiracao: { [Op.lt]: new Date() } }
    });
    const notificacoes = [];
    for (const transacao of vencidos) {
      const resgate = new Resgate(transacao);
      await sequelize.transaction(t => resgate.expirar(t));
      notificacoes.push(...resgate.notificacoes);
    }
    return notificacoes;
  }

  // Migração de dados antigos (antes do Lab05 não existia "status")
  async migrarResgatesLegados() {
    const dias = config().obter('validadeCupomDias');
    const legados = await Transacao.findAll({ where: { tipo: 'RESGATE', status: null } });
    for (const tr of legados) {
      tr.status = tr.cupom_utilizado ? 'CONFIRMADO' : 'AGUARDANDO_UTILIZACAO';
      if (!tr.data_expiracao) tr.data_expiracao = new Date(new Date(tr.createdAt).getTime() + dias * 86400000);
      await tr.save();
    }
    return legados.length;
  }
}

module.exports = new TransacaoDAO();
module.exports.ErroNegocio = ErroNegocio;

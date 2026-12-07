const { Professor, Usuario, InstituicaoEnsino } = require('../models');
const ConfiguracaoSistema = require('../config/ConfiguracaoSistema');

// Lab05 - 2.1: valor vem do Singleton (antes era a constante fixa 1000)
const creditoSemestral = () => ConfiguracaoSistema.getInstancia().obter('creditoSemestralProfessor');
const CREDITO_SEMESTRAL = 1000; // apenas o valor padrão, mantido por compatibilidade

function semestreAtual(data = new Date()) {
  return `${data.getFullYear()}-${data.getMonth() < 6 ? 1 : 2}`;
}

class ProfessorDAO {
  async buscarPorId(id) {
    const professor = await Professor.findByPk(id, {
      include: [
        { model: Usuario, as: 'usuario', attributes: ['id_usuario', 'login', 'tipo_perfil'] },
        { model: InstituicaoEnsino, as: 'instituicao', attributes: ['id_instituicao', 'nome'] }
      ]
    });
    if (professor) await this.garantirCreditoSemestral(professor);
    return professor;
  }

  // Regra de negócio: a cada semestre o professor recebe N moedas (configurável), acumuláveis.
  async garantirCreditoSemestral(professor, transaction) {
    const atual = semestreAtual();
    if (professor.semestre_ultimo_credito !== atual) {
      professor.saldo_moedas += creditoSemestral();
      professor.semestre_ultimo_credito = atual;
      await professor.save({ transaction });
    }
    return professor;
  }

  async criar(dados, senha, transaction) {
    const usuario = await Usuario.create({ login: dados.email, senha, tipo_perfil: 'PROFESSOR' }, { transaction });
    return Professor.create({ ...dados, id_usuario: usuario.id_usuario }, { transaction });
  }
}

module.exports = new ProfessorDAO();
module.exports.semestreAtual = semestreAtual;
module.exports.CREDITO_SEMESTRAL = CREDITO_SEMESTRAL;

const { Notificacao } = require('../models');
const AlunoDAO = require('../dao/AlunoDAO');
const TransacaoDAO = require('../dao/TransacaoDAO');
const { enviarEmail } = require('../services/EmailService');

function tratarErro(res, error, msg) {
  if (error.status) return res.status(error.status).json({ error: error.message });
  console.error(msg, error);
  return res.status(500).json({ error: msg });
}

class AlunoPortalController {
  async meusDados(req, res) {
    try {
      const aluno = await AlunoDAO.buscarPorId(req.auth.id_entidade);
      if (!aluno) return res.status(404).json({ error: 'Aluno não encontrado.' });
      return res.json(aluno);
    } catch (e) { return tratarErro(res, e, 'Erro ao buscar dados do aluno.'); }
  }

  // US02 - extrato com saldo, recebimentos e trocas
  async extrato(req, res) {
    try {
      const aluno = await AlunoDAO.buscarPorId(req.auth.id_entidade);
      const transacoes = await TransacaoDAO.extratoAluno(req.auth.id_entidade);
      const recebido = transacoes.filter(t => t.tipo === 'ENVIO').reduce((s, t) => s + t.valor, 0);
      const gasto = transacoes.filter(t => t.tipo === 'RESGATE').reduce((s, t) => s + t.valor, 0);
      return res.json({ saldo: aluno.saldo_moedas, total_recebido: recebido, total_resgatado: gasto, transacoes });
    } catch (e) { return tratarErro(res, e, 'Erro ao consultar extrato.'); }
  }

  // US03 + US04 + US08 - troca por vantagem e notificações por e-mail
  async resgatar(req, res) {
    try {
      const id_vantagem = parseInt(req.body.id_vantagem, 10);
      if (!id_vantagem) return res.status(400).json({ error: 'Informe a vantagem.' });

      const { transacao, aluno, vantagem, documento } = await TransacaoDAO.resgatarVantagem(req.auth.id_entidade, id_vantagem);
      const codigo = transacao.codigo_cupom;

      // US04 - e-mail ao aluno com o documento gerado pela fábrica (cupom, comprovante ou voucher)
      const email = documento.paraEmail();
      await enviarEmail({ para: aluno.email, id_usuario: aluno.id_usuario, assunto: email.assunto, html: email.html });

      // US08 - e-mail ao parceiro com o mesmo código para conferência
      await enviarEmail({
        para: vantagem.empresa.email,
        id_usuario: vantagem.empresa.id_usuario,
        assunto: `Novo resgate: ${vantagem.nome}`,
        html: `<p>O aluno <b>${aluno.nome}</b> (${aluno.email}) resgatou a vantagem <b>${vantagem.nome}</b>.</p>
               <p>Código para conferência na troca presencial:</p>
               <h2 style="letter-spacing:3px">${codigo}</h2>`
      });

      return res.status(201).json({
        message: `Vantagem resgatada! ${documento.titulo()} enviado para seu e-mail.`,
        codigo_cupom: codigo, status: transacao.status, documento: documento.paraJSON(), saldo: aluno.saldo_moedas
      });
    } catch (e) { return tratarErro(res, e, 'Erro ao resgatar vantagem.'); }
  }

  // Lab05 - 2.3: aluno cancela um resgate ainda não utilizado (State decide se pode)
  async cancelarResgate(req, res) {
    try {
      const { transacao, resgate } = await TransacaoDAO.cancelarResgate(
        parseInt(req.params.id, 10), { id_aluno: req.auth.id_entidade }, 'cancelado pelo aluno');
      for (const n of resgate.notificacoes) await enviarEmail(n);
      return res.json({ message: 'Resgate cancelado e moedas devolvidas.', status: transacao.status });
    } catch (e) { return tratarErro(res, e, 'Erro ao cancelar resgate.'); }
  }

  // Caixa de e-mails do usuário logado (qualquer perfil)
  async notificacoes(req, res) {
    try {
      const lista = await Notificacao.findAll({ where: { id_usuario: req.auth.id_usuario }, order: [['createdAt', 'DESC']] });
      return res.json(lista);
    } catch (e) { return tratarErro(res, e, 'Erro ao buscar notificações.'); }
  }
}

module.exports = new AlunoPortalController();

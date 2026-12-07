const ConfiguracaoSistema = require('../config/ConfiguracaoSistema');

function tratarErro(res, error, msg) {
  if (error.status) return res.status(error.status).json({ error: error.message });
  console.error(msg, error);
  return res.status(500).json({ error: msg });
}

// Lab05 - 2.1: consulta (qualquer usuário autenticado) e atualização (somente ADMIN, checado na rota)
class ConfiguracaoController {
  listar(req, res) {
    return res.json(ConfiguracaoSistema.getInstancia().listar());
  }

  async atualizar(req, res) {
    try {
      const config = ConfiguracaoSistema.getInstancia();
      const alteracoes = req.params.chave ? { [req.params.chave]: req.body.valor } : req.body;
      if (!alteracoes || !Object.keys(alteracoes).length) return res.status(400).json({ error: 'Nenhuma configuração informada.' });
      const atualizadas = [];
      for (const [chave, valor] of Object.entries(alteracoes)) atualizadas.push(await config.atualizar(chave, valor));
      return res.json({ message: 'Configurações atualizadas.', configuracoes: atualizadas });
    } catch (e) { return tratarErro(res, e, 'Erro ao atualizar configurações.'); }
  }
}

module.exports = new ConfiguracaoController();

const VantagemDAO = require('../dao/VantagemDAO');
const TransacaoDAO = require('../dao/TransacaoDAO');
const ConfiguracaoSistema = require('../config/ConfiguracaoSistema');
const { DocumentoFactory } = require('../services/documentos/DocumentoFactory');
const { enviarEmail } = require('../services/EmailService');

function tratarErro(res, error, msg) {
  if (error.status) return res.status(error.status).json({ error: error.message });
  console.error(msg, error);
  return res.status(500).json({ error: msg });
}

function validarDados({ nome, descricao, foto, custo_moedas }, parcial = false) {
  if (!parcial || nome !== undefined) if (!nome || !String(nome).trim()) return 'Informe o nome da vantagem.';
  if (!parcial || descricao !== undefined) if (!descricao || !String(descricao).trim()) return 'Informe a descrição.';
  if (!parcial || foto !== undefined) if (!foto) return 'A foto do produto é obrigatória.';
  if (!parcial || custo_moedas !== undefined) {
    const c = parseInt(custo_moedas, 10);
    if (!Number.isInteger(c) || c <= 0) return 'O custo em moedas deve ser um inteiro maior que zero.';
  }
  return null;
}

// Lab05 - 2.4: dados da categoria (define o documento emitido) + limite vindo do Singleton (2.1)
function dadosCategoria(body, atual = {}) {
  const categoria = body.categoria ?? atual.categoria ?? 'PRODUTO';
  if (!DocumentoFactory.categorias().includes(categoria)) return { erro: `Categoria inválida. Use: ${DocumentoFactory.categorias().join(', ')}.` };
  const pct = body.percentual_desconto !== undefined && body.percentual_desconto !== '' && body.percentual_desconto !== null
    ? parseInt(body.percentual_desconto, 10) : (body.percentual_desconto === undefined ? atual.percentual_desconto ?? null : null);
  const valor = body.valor_beneficio !== undefined && body.valor_beneficio !== '' && body.valor_beneficio !== null
    ? Number(body.valor_beneficio) : (body.valor_beneficio === undefined ? atual.valor_beneficio ?? null : null);
  const maxPct = ConfiguracaoSistema.getInstancia().obter('percentualMaximoBeneficio');
  if (pct !== null && (!Number.isInteger(pct) || pct <= 0 || pct > maxPct)) return { erro: `O percentual de desconto deve estar entre 1 e ${maxPct}%.` };
  if (valor !== null && (isNaN(valor) || valor <= 0)) return { erro: 'O valor do benefício deve ser maior que zero.' };
  if (categoria === 'RESTAURANTE' && pct === null && valor === null) return { erro: 'Informe o percentual ou o valor do desconto do restaurante.' };
  if (categoria === 'MENSALIDADE' && valor === null) return { erro: 'Informe o valor do benefício na mensalidade.' };
  return { dados: { categoria, percentual_desconto: pct, valor_beneficio: valor } };
}

class VantagemController {
  // Catálogo visível para alunos
  async listar(req, res) {
    try { return res.json(await VantagemDAO.listarAtivas()); }
    catch (e) { return tratarErro(res, e, 'Erro ao listar vantagens.'); }
  }

  async minhas(req, res) {
    try { return res.json(await VantagemDAO.listarPorEmpresa(req.auth.id_entidade)); }
    catch (e) { return tratarErro(res, e, 'Erro ao listar vantagens.'); }
  }

  // US07 - cadastrar vantagem com descrição, foto e custo
  async criar(req, res) {
    try {
      const erro = validarDados(req.body);
      if (erro) return res.status(400).json({ error: erro });
      const cat = dadosCategoria(req.body);
      if (cat.erro) return res.status(400).json({ error: cat.erro });
      const { nome, descricao, foto, custo_moedas } = req.body;
      const v = await VantagemDAO.criar({
        nome: nome.trim(), descricao: descricao.trim(), foto, ...cat.dados,
        custo_moedas: parseInt(custo_moedas, 10), id_empresa: req.auth.id_entidade
      });
      return res.status(201).json(v);
    } catch (e) { return tratarErro(res, e, 'Erro ao cadastrar vantagem.'); }
  }

  async atualizar(req, res) {
    try {
      const v = await VantagemDAO.buscarPorId(req.params.id);
      if (!v || v.id_empresa !== req.auth.id_entidade) return res.status(404).json({ error: 'Vantagem não encontrada.' });
      const erro = validarDados(req.body, true);
      if (erro) return res.status(400).json({ error: erro });
      const dados = {};
      ['nome', 'descricao', 'foto', 'ativa'].forEach(k => { if (req.body[k] !== undefined) dados[k] = req.body[k]; });
      if (req.body.custo_moedas !== undefined) dados.custo_moedas = parseInt(req.body.custo_moedas, 10);
      const cat = dadosCategoria(req.body, v);
      if (cat.erro) return res.status(400).json({ error: cat.erro });
      Object.assign(dados, cat.dados);
      return res.json(await VantagemDAO.atualizar(v, dados));
    } catch (e) { return tratarErro(res, e, 'Erro ao atualizar vantagem.'); }
  }

  async remover(req, res) {
    try {
      const v = await VantagemDAO.buscarPorId(req.params.id);
      if (!v || v.id_empresa !== req.auth.id_entidade) return res.status(404).json({ error: 'Vantagem não encontrada.' });
      await VantagemDAO.remover(v);
      return res.json({ message: 'Vantagem removida do catálogo.' });
    } catch (e) { return tratarErro(res, e, 'Erro ao remover vantagem.'); }
  }

  // US08 - resgates recebidos e conferência de cupom
  async resgates(req, res) {
    try { return res.json(await TransacaoDAO.resgatesEmpresa(req.auth.id_entidade)); }
    catch (e) { return tratarErro(res, e, 'Erro ao listar resgates.'); }
  }

  async validarCupom(req, res) {
    try {
      if (!req.body.codigo) return res.status(400).json({ error: 'Informe o código do cupom.' });
      const { transacao: t, resgate } = await TransacaoDAO.validarCupom(req.auth.id_entidade, req.body.codigo);
      for (const n of resgate.notificacoes) await enviarEmail(n);
      return res.json({ message: `Cupom válido! ${t.aluno.nome} — ${t.vantagem.nome}. Troca confirmada.`, transacao: t });
    } catch (e) {
      for (const n of e.notificacoes || []) await enviarEmail(n);
      return tratarErro(res, e, 'Erro ao validar cupom.');
    }
  }

  // Lab05 - 2.3: empresa cancela um resgate (estorna as moedas ao aluno)
  async cancelarResgate(req, res) {
    try {
      const { transacao, resgate } = await TransacaoDAO.cancelarResgate(
        parseInt(req.params.id, 10), { id_empresa: req.auth.id_entidade }, 'cancelado pela empresa parceira');
      for (const n of resgate.notificacoes) await enviarEmail(n);
      return res.json({ message: 'Resgate cancelado e moedas devolvidas ao aluno.', status: transacao.status });
    } catch (e) { return tratarErro(res, e, 'Erro ao cancelar resgate.'); }
  }
}

module.exports = new VantagemController();

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Lab05 - 2.1: parâmetros globais persistidos (chave/valor), lidos pelo Singleton ConfiguracaoSistema
const Configuracao = sequelize.define('Configuracao', {
  chave: { type: DataTypes.STRING, primaryKey: true },
  valor: { type: DataTypes.STRING, allowNull: false }
}, {
  tableName: 'configuracoes',
  timestamps: true
});

module.exports = Configuracao;

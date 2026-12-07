const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const EmpresaParceira = require('./EmpresaParceira');

const Vantagem = sequelize.define('Vantagem', {
  id_vantagem: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nome: { type: DataTypes.STRING, allowNull: false },
  descricao: { type: DataTypes.TEXT, allowNull: false },
  foto: { type: DataTypes.TEXT, allowNull: false }, // URL ou imagem em Data URL (base64)
  custo_moedas: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
  ativa: { type: DataTypes.BOOLEAN, defaultValue: true },
  // Lab05 - 2.4: a categoria define qual documento a fábrica emite no resgate
  categoria: { type: DataTypes.ENUM('RESTAURANTE', 'MENSALIDADE', 'PRODUTO'), allowNull: false, defaultValue: 'PRODUTO' },
  percentual_desconto: { type: DataTypes.INTEGER, allowNull: true }, // RESTAURANTE (limitado pela configuração)
  valor_beneficio: { type: DataTypes.FLOAT, allowNull: true },       // RESTAURANTE (valor fixo) ou MENSALIDADE (R$)
  id_empresa: { type: DataTypes.INTEGER, allowNull: false }
}, {
  tableName: 'vantagens',
  timestamps: true
});

Vantagem.belongsTo(EmpresaParceira, { foreignKey: 'id_empresa', as: 'empresa' });
EmpresaParceira.hasMany(Vantagem, { foreignKey: 'id_empresa', as: 'vantagens' });

module.exports = Vantagem;

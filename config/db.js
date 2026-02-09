import { Sequelize } from 'sequelize';
import configJson from './config.js';

const config = configJson.development;

const sequelize = new Sequelize(config.database, config.username, config.password, {
  host: config.host,
  dialect: config.dialect
});

export default sequelize;


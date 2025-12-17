import * as SQLite from 'expo-sqlite';

class Database {
  constructor() {
    this.db = null;
  }

  async init() {
    try {
      console.log('🔄 Починаємо ініціалізацію БД...');
      this.db = await SQLite.openDatabaseAsync('magnetometer.db');
      console.log('✅ БД відкрита успішно');
      
      await this.createTables();
      console.log('✅ База даних повністю ініціалізована');
      
      await this.verifyTables();
    } catch (error) {
      console.error('❌ Помилка БД:', error);
    }
  }

  async createTables() {
    const query = `
      CREATE TABLE IF NOT EXISTS magnetometer_data (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp INTEGER NOT NULL,
        azimuth REAL NOT NULL,
        magnetic_field REAL,
        measurement_type TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_timestamp ON magnetometer_data(timestamp);
      CREATE INDEX IF NOT EXISTS idx_azimuth ON magnetometer_data(azimuth);
    `;
    
    try {
      console.log('🔄 Створюємо таблиці...');
      await this.db.execAsync(query);
      console.log('✅ Таблиці створені');
    } catch (error) {
      console.error('❌ Помилка створення таблиць:', error);
    }
  }

  async verifyTables() {
    try {
      const result = await this.db.getAllAsync(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='magnetometer_data'"
      );
      console.log('📋 Існуючі таблиці:', result);
      
      const count = await this.db.getFirstAsync('SELECT COUNT(*) as count FROM magnetometer_data');
      console.log('📊 Кількість записів у БД:', count);
    } catch (error) {
      console.error('❌ Помилка перевірки таблиць:', error);
    }
  }

  getDatabase() {
    if (!this.db) {
      console.warn('⚠️ База даних не ініціалізована!');
    }
    return this.db;
  }
}

export default new Database();
import Database from '../database/Database';


class MagnetometerDAO {
  async _waitForDB() {
    let attempts = 0;
    while (!Database.getDatabase() && attempts < 50) {
      await new Promise(resolve => setTimeout(resolve, 100));
      attempts++;
    }
    
    const db = Database.getDatabase();
    if (!db) {
      throw new Error('База даних не ініціалізована після очікування');
    }
    return db;
  }

  async addReading(azimuth, magneticField = null) {
    const db = await this._waitForDB();
    const timestamp = Date.now();
    
    try {
      console.log('➕ Додаємо запис:', { azimuth, magneticField, timestamp });
      
      const result = await db.runAsync(
        'INSERT INTO magnetometer_data (timestamp, azimuth, magnetic_field, measurement_type) VALUES (?, ?, ?, ?)',
        [timestamp, azimuth, magneticField, 'compass']
      );
      
      console.log('✅ Запис додано, ID:', result.lastInsertRowId);
      return result.lastInsertRowId;
    } catch (error) {
      console.error('❌ Помилка додавання:', error);
      throw error;
    }
  }

  async getAllReadings() {
    const db = await this._waitForDB();
    
    try {
      console.log('📖 Читаємо всі записи...');
      const results = await db.getAllAsync('SELECT * FROM magnetometer_data ORDER BY timestamp DESC');
      console.log('✅ Отримано записів:', results.length);
      return results;
    } catch (error) {
      console.error('❌ Помилка читання:', error);
      return [];
    }
  }

  async getReadingsByTimeRange(startTime, endTime) {
    const db = await this._waitForDB();
    
    try {
      console.log('📅 Читаємо записи з діапазону:', { startTime, endTime });
      const results = await db.getAllAsync(
        'SELECT * FROM magnetometer_data WHERE timestamp BETWEEN ? AND ? ORDER BY timestamp ASC',
        [startTime, endTime]
      );
      console.log('✅ Знайдено записів:', results.length);
      return results;
    } catch (error) {
      console.error('❌ Помилка читання діапазону:', error);
      return [];
    }
  }

  async getStatistics(startTime = 0, endTime = Date.now()) {
    const db = await this._waitForDB();
    
    try {
      const stats = await db.getFirstAsync(
        `SELECT COUNT(*) as count, AVG(azimuth) as average, 
         MIN(azimuth) as minimum, MAX(azimuth) as maximum
         FROM magnetometer_data WHERE timestamp BETWEEN ? AND ?`,
        [startTime, endTime]
      );
      console.log('📊 Статистика:', stats);
      return stats;
    } catch (error) {
      console.error('❌ Помилка статистики:', error);
      return { count: 0, average: 0, minimum: 0, maximum: 0 };
    }
  }

  async getDirectionDistribution(startTime = 0, endTime = Date.now()) {
    const db = await this._waitForDB();
    
    try {
      const readings = await this.getReadingsByTimeRange(startTime, endTime);
      
      const sectors = {
        'Північ': 0,
        'Північний схід': 0,
        'Схід': 0,
        'Південний схід': 0,
        'Південь': 0,
        'Південний захід': 0,
        'Захід': 0,
        'Північний захід': 0
      };

      readings.forEach(r => {
        const az = r.azimuth;
        if (az >= 337.5 || az < 22.5) sectors['Північ']++;
        else if (az >= 22.5 && az < 67.5) sectors['Північний схід']++;
        else if (az >= 67.5 && az < 112.5) sectors['Схід']++;
        else if (az >= 112.5 && az < 157.5) sectors['Південний схід']++;
        else if (az >= 157.5 && az < 202.5) sectors['Південь']++;
        else if (az >= 202.5 && az < 247.5) sectors['Південний захід']++;
        else if (az >= 247.5 && az < 292.5) sectors['Захід']++;
        else if (az >= 292.5 && az < 337.5) sectors['Північний захід']++;
      });

      return sectors;
    } catch (error) {
      console.error('❌ Помилка розподілу напрямків:', error);
      return {};
    }
  }

  async deleteOldReadings(hoursOld = 24) {
    const db = await this._waitForDB();
    const cutoffTime = Date.now() - (hoursOld * 60 * 60 * 1000);
    
    try {
      const result = await db.runAsync('DELETE FROM magnetometer_data WHERE timestamp < ?', [cutoffTime]);
      console.log('🗑️ Видалено старих записів:', result.changes);
      return result.changes;
    } catch (error) {
      console.error('❌ Помилка видалення:', error);
      return 0;
    }
  }

  async deleteAllReadings() {
    const db = await this._waitForDB();
    
    try {
      const result = await db.runAsync('DELETE FROM magnetometer_data');
      console.log('🗑️ Видалено всіх записів:', result.changes);
      return result.changes;
    } catch (error) {
      console.error('❌ Помилка видалення всіх записів:', error);
      return 0;
    }
  }

  async getLatestReading() {
    const db = await this._waitForDB();
    
    try {
      const result = await db.getFirstAsync(
        'SELECT * FROM magnetometer_data ORDER BY timestamp DESC LIMIT 1'
      );
      console.log('🔍 Останній запис:', result);
      return result;
    } catch (error) {
      console.error('❌ Помилка читання останнього запису:', error);
      return null;
    }
  }
}


export default new MagnetometerDAO();

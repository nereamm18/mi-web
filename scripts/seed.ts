import { db } from '@/db';
import { alertConfigurations, crews } from '@/db/schema';

if (process.env.TOTALUM_ENV !== 'dev') throw new Error('seed: dev database only');

const now = Date.now();
const ago = (days: number) => new Date(now - days * 86_400_000);
const site = (id: string, name: string, place: string, latitude: number, longitude: number, workStart: string, workEnd: string, days: number) => ({
  id, name, place, latitude, longitude, workStart, workEnd, thresholdCaution: 27, thresholdDanger: 32, thresholdExtreme: 40,
  isPrimary: false, createdAt: ago(days), updatedAt: ago(days),
});

await db.batch([
  db.insert(alertConfigurations).values([
    site('seed-sevilla', 'Obra Residencial Nervión', 'Sevilla, Andalucía', 37.3828, -5.9732, '06:30', '14:30', 30),
    site('seed-cordoba', 'Nave logística Córdoba Sur', 'Córdoba, Andalucía', 37.8882, -4.7794, '07:00', '15:00', 21),
  ]).onConflictDoNothing(),
  db.insert(alertConfigurations).values([
    site('seed-murcia', 'Invernaderos Campo de Cartagena', 'Murcia, Región de Murcia', 37.9922, -1.1307, '06:00', '13:00', 12),
  ]).onConflictDoNothing(),
  db.insert(crews).values([
    { id: 'seed-c1', name: 'Cuadrilla de estructura', leader: 'Javier Morales', workers: 8, activity: 'Encofrado y hormigonado en cubierta', alertConfigurationId: 'starter-madrid', shiftStart: '07:00', shiftEnd: '15:00', createdAt: ago(20) },
    { id: 'seed-c2', name: 'Equipo de mantenimiento', leader: 'Lucía Fernández', workers: 4, activity: 'Revisión de instalaciones exteriores', alertConfigurationId: 'starter-madrid', shiftStart: '09:00', shiftEnd: '17:00', createdAt: ago(18) },
    { id: 'seed-c3', name: 'Cuadrilla de albañilería', leader: 'Antonio Ruiz', workers: 6, activity: 'Fachada sur, andamio', alertConfigurationId: 'seed-sevilla', shiftStart: '06:30', shiftEnd: '14:30', createdAt: ago(15) },
    { id: 'seed-c4', name: 'Equipo de impermeabilización', leader: 'Rocío Jiménez', workers: 3, activity: 'Tela asfáltica en azotea', alertConfigurationId: 'seed-sevilla', shiftStart: '07:00', shiftEnd: '13:00', createdAt: ago(14) },
    { id: 'seed-c5', name: 'Turno de carga y descarga', leader: 'Manuel Ortega', workers: 10, activity: 'Muelles exteriores', alertConfigurationId: 'seed-cordoba', shiftStart: '07:00', shiftEnd: '15:00', createdAt: ago(10) },
  ]).onConflictDoNothing(),
  db.insert(crews).values([
    { id: 'seed-c6', name: 'Turno de tarde almacén', leader: 'Elena Castro', workers: 7, activity: 'Preparación de pedidos en patio', alertConfigurationId: 'seed-cordoba', shiftStart: '15:00', shiftEnd: '22:00', createdAt: ago(9) },
    { id: 'seed-c7', name: 'Cuadrilla de recolección', leader: 'Francisco Navarro', workers: 12, activity: 'Recogida en invernadero', alertConfigurationId: 'seed-murcia', shiftStart: '06:00', shiftEnd: '13:00', createdAt: ago(6) },
    { id: 'seed-c8', name: 'Equipo de riego', leader: 'Carmen López', workers: 3, activity: 'Mantenimiento de goteo al aire libre', alertConfigurationId: 'seed-murcia', shiftStart: '08:00', shiftEnd: '14:00', createdAt: ago(3) },
  ]).onConflictDoNothing(),
]);
console.log('seeded');

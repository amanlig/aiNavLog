import { useLocalSearchParams } from 'expo-router';
import { MaintenanceRecords } from '../../components/MaintenanceRecords';

export default function EngineMaintenanceScreen() {
  const { view } = useLocalSearchParams<{ view?: string }>();
  return <MaintenanceRecords system="engine" legacyImages={view === '2d'} />;
}

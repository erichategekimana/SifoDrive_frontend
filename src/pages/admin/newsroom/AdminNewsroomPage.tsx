import React from 'react';
import { useAdminSettingsData } from '../../../features/settings/hooks/useAdminSettingsData';
import { NewsroomSettingsSection } from '../../../features/settings/components/NewsroomSettingsSection';

export const AdminNewsroomPage: React.FC = () => {
  const {
    platformConfig,
    setPlatformConfig,
    handleUpdateNewsroom,
  } = useAdminSettingsData();

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1440px', margin: '0 auto' }}>
      <NewsroomSettingsSection
        platformConfig={platformConfig}
        setPlatformConfig={setPlatformConfig}
        onUpdateNewsroom={handleUpdateNewsroom}
      />
    </div>
  );
};

export default AdminNewsroomPage;


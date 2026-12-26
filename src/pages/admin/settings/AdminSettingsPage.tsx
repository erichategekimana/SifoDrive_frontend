import React, { Suspense } from 'react';
import { useAdminSettingsData } from '../../../features/settings/hooks/useAdminSettingsData';
import { SettingsHeader } from '../../../features/settings/components/SettingsHeader';
import { SettingsTabsNav } from '../../../features/settings/components/SettingsTabsNav';
import { Spinner } from '../../../components/common/Spinner';
import { lazyLoad } from '../../../routes/lazyLoad';

const PlatformSettingsSection = lazyLoad(
  () => import('../../../features/settings/components/PlatformSettingsSection'),
  'PlatformSettingsSection'
);
const FinanceSettingsSection = lazyLoad(
  () => import('../../../features/settings/components/FinanceSettingsSection'),
  'FinanceSettingsSection'
);
const OperationalRulesSection = lazyLoad(
  () => import('../../../features/settings/components/OperationalRulesSection'),
  'OperationalRulesSection'
);
const NotificationSettingsSection = lazyLoad(
  () => import('../../../features/settings/components/NotificationSettingsSection'),
  'NotificationSettingsSection'
);
const AcademyConfigSection = lazyLoad(
  () => import('../../../features/settings/components/AcademyConfigSection'),
  'AcademyConfigSection'
);

export const AdminSettingsPage: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    platformConfig,
    setPlatformConfig,
    featureFlags,
    setFeatureFlags,
    handleResetPlatformDefaults,
    pricing,
    setPricing,
    rules,
    setRules,
    notifications,
    setNotifications,
    academy,
    setAcademy,
    formatRwf,
    handleSave,
    isSaving,
  } = useAdminSettingsData();

  return (
    <div style={{ padding: '24px 32px', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Top Header */}
      <SettingsHeader onSave={handleSave} isSaving={isSaving} />

      {/* Tabs */}
      <SettingsTabsNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <Suspense fallback={<div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}><Spinner /></div>}>
        {/* 0. Platform Settings Tab */}
        {activeTab === 'platform' && (
          <PlatformSettingsSection
            platformConfig={platformConfig}
            setPlatformConfig={setPlatformConfig}
            featureFlags={featureFlags}
            setFeatureFlags={setFeatureFlags}
            onResetDefaults={handleResetPlatformDefaults}
            onSave={handleSave}
            isSaving={isSaving}
          />
        )}

        {/* 1. Finance Tab */}
        {activeTab === 'finance' && (
          <FinanceSettingsSection
            pricing={pricing}
            setPricing={setPricing}
            formatRwf={formatRwf}
          />
        )}

        {/* 2. Operational Rules Tab */}
        {activeTab === 'rules' && (
          <OperationalRulesSection
            rules={rules}
            setRules={setRules}
          />
        )}

        {/* 3. Notifications Tab */}
        {activeTab === 'notifications' && (
          <NotificationSettingsSection
            notifications={notifications}
            setNotifications={setNotifications}
          />
        )}

        {/* 4. Academy Profile Tab */}
        {activeTab === 'academy' && (
          <AcademyConfigSection
            academy={academy}
            setAcademy={setAcademy}
          />
        )}
      </Suspense>
    </div>
  );
};

export default AdminSettingsPage;

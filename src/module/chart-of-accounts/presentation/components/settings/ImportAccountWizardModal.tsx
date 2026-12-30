import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Stack, Stepper } from '@mantine/core';
import { IconUpload } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { useAuthStore } from '@/store/useAuthentications';
import { useMyGrants } from '@/module/user-management';
import type { AccountImportParsedData } from '@/module/chart-of-accounts/domain/settingAccount';
import {
  buildImportPreviewRows,
  type ImportFilter,
} from '@/module/chart-of-accounts/domain/importPreview';
import { useAccountSettings } from '../../hooks/useAccountSettings';
import { ImportUploadActions, ImportUploadStep } from './ImportUploadStep';
import { ImportPreviewActions, ImportPreviewStep } from './ImportPreviewStep';
import { ImportDoneStep } from './ImportDoneStep';
import { SettingModalHeader } from './SettingModalHeader';
import { ACCOUNT_DIALOG } from './accountDialog';

interface ImportAccountWizardModalProps {
  opened: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const ImportAccountWizardModal: React.FC<ImportAccountWizardModalProps> = ({
  opened,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation('chartOfAccounts');
  const [activeStep, setActiveStep] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<AccountImportParsedData | null>(null);
  const [filterType, setFilterType] = useState<ImportFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [resultCount, setResultCount] = useState(0);
  const generation = useRef(0);
  const accessToken = useAuthStore((state) => state.accessToken);
  const { can, isReady } = useMyGrants();
  const canCreate = isReady && can('JP-GL', 'create');
  const canRead = isReady && can('JP-GL', 'read');

  const {
    downloadTemplate,
    isDownloadingTemplate,
    uploadImport,
    isUploading,
    commitImport,
    isCommitting,
  } = useAccountSettings();

  const handleResetWizard = () => {
    generation.current += 1;
    setActiveStep(0);
    setSelectedFile(null);
    setParsedData(null);
    setFilterType('all');
    setSearchQuery('');
    setResultCount(0);
  };

  useEffect(() => {
    generation.current += 1;
    setActiveStep(0);
    setSelectedFile(null);
    setParsedData(null);
    setFilterType('all');
    setSearchQuery('');
    setResultCount(0);
  }, [accessToken]);

  const handleFileChange = (file: File | null) => {
    generation.current += 1;
    setSelectedFile(file);
    setParsedData(null);
  };

  const handleClose = () => {
    if (isCommitting) return;
    handleResetWizard();
    onClose();
  };

  // Step 1: Upload & Parse
  const handleUploadAndValidate = async () => {
    if (!selectedFile || !canCreate) return;
    const { current } = generation;
    try {
      const result = await uploadImport(selectedFile);
      if (current !== generation.current) return;
      setParsedData(result);
      setActiveStep(1);
    } catch {
      if (current !== generation.current) return;
      setParsedData(null);
      setActiveStep(0);
    }
  };

  // Step 2: Commit correct data
  const handleCommit = async () => {
    if (
      !selectedFile ||
      !parsedData ||
      !canCreate ||
      isCommitting ||
      !parsedData.summary.canImport ||
      !parsedData.summary.previewToken ||
      parsedData.summary.invalidRows > 0 ||
      parsedData.summary.validRows === 0
    ) {
      return;
    }
    const { current } = generation;
    try {
      const committed = await commitImport({
        file: selectedFile,
        previewToken: parsedData.summary.previewToken,
      });
      setResultCount(committed.imported);
      setParsedData(null);
      setActiveStep(2);
      onSuccess?.();
    } catch {
      if (current !== generation.current) return;
      setParsedData(null);
      setActiveStep(0);
    }
  };

  // Filter preview table items
  const correctItems = parsedData?.correctData || [];
  const wrongItems = parsedData?.wrongData || [];

  const combinedItems = useMemo(
    () =>
      buildImportPreviewRows(
        correctItems,
        wrongItems,
        parsedData?.wrongMessages || [],
        filterType,
        searchQuery
      ),
    [correctItems, wrongItems, parsedData?.wrongMessages, filterType, searchQuery]
  );

  const footer =
    activeStep === 0 ? (
      <ImportUploadActions
        onCancel={handleClose}
        onValidate={handleUploadAndValidate}
        isUploading={isUploading}
        disabled={!selectedFile || !canCreate}
      />
    ) : activeStep === 1 ? (
      <ImportPreviewActions
        validCount={parsedData?.summary.validRows || 0}
        invalidCount={parsedData?.summary.invalidRows || 0}
        canImport={
          canCreate &&
          parsedData?.summary.canImport === true &&
          Boolean(parsedData?.summary.previewToken)
        }
        isCommitting={isCommitting}
        onBack={() => {
          setParsedData(null);
          setActiveStep(0);
        }}
        onCommit={handleCommit}
      />
    ) : undefined;

  return (
    <ModalFrame
      opened={opened}
      onClose={handleClose}
      {...ACCOUNT_DIALOG}
      title={
        <SettingModalHeader
          tone="import"
          icon={IconUpload}
          title={t('settings.import.title')}
          subtitle={t('settings.import.subtitle')}
        />
      }
      footer={footer}
    >
      <Stack gap="md">
        <Stepper active={activeStep} allowNextStepsSelect={false} size="sm" mb="xs">
          <Stepper.Step
            label={t('settings.import.step1Label')}
            description={t('settings.import.step1Desc')}
          />
          <Stepper.Step
            label={t('settings.import.step2Label')}
            description={t('settings.import.step2Desc')}
          />
          <Stepper.Step
            label={t('settings.import.step3Label')}
            description={t('settings.import.step3Desc')}
          />
        </Stepper>

        {activeStep === 0 && (
          <ImportUploadStep
            selectedFile={selectedFile}
            onFileChange={handleFileChange}
            onDownloadTemplate={() => downloadTemplate()}
            canDownload={canRead}
            isDownloadingTemplate={isDownloadingTemplate}
            isUploading={isUploading}
            canUpload={canCreate}
          />
        )}

        {activeStep === 1 && (
          <ImportPreviewStep
            totalRows={parsedData?.summary.totalRows || 0}
            validCount={parsedData?.summary.validRows || 0}
            invalidCount={parsedData?.summary.invalidRows || 0}
            rows={combinedItems}
            filter={filterType}
            onFilterChange={setFilterType}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        )}

        {activeStep === 2 && <ImportDoneStep importedCount={resultCount} onClose={handleClose} />}
      </Stack>
    </ModalFrame>
  );
};

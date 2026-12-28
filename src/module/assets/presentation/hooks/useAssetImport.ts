import { useMutation } from '@tanstack/react-query';
import {
  commitAssetImport,
  downloadAssetImportTemplate,
  previewAssetImport,
} from '@/module/assets/infrastructure/assetImportApi';
import { useInvalidateAssets } from '@/module/assets/presentation/hooks/useAssetQueries';

export const useAssetImport = () => {
  const invalidate = useInvalidateAssets();
  const template = useMutation({ mutationFn: downloadAssetImportTemplate });
  const preview = useMutation({ mutationFn: previewAssetImport });
  const commit = useMutation({
    mutationFn: ({ file, token }: { file: File; token: string }) => commitAssetImport(file, token),
    onSuccess: invalidate,
  });
  return { template, preview, commit };
};

import { useEffect, useRef, useState } from 'react';
import { Button, Center, Loader, Stack, Text } from '@mantine/core';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import {
  consumeOAuthState,
  createOAuthState,
  oauthAuthorizeUrl,
} from '@/module/authentication/domain/oauthState';
import { fetchOAuthConfig } from '@/module/authentication/infrastructure/authApi';

export default function OAuthRedirectPage() {
  const { t } = useTranslation('authentication');
  const [params] = useSearchParams();
  const siteId = params.get('id_site')?.trim() ?? '';
  const [error, setError] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!siteId) {
      setError(true);
      return;
    }
    fetchOAuthConfig()
      .then((config) => {
        const state = createOAuthState();
        const url = oauthAuthorizeUrl(config, siteId, state, window.location.origin);
        window.location.assign(url);
      })
      .catch(() => {
        consumeOAuthState(null);
        setError(true);
      });
  }, [siteId]);

  return (
    <Center h="100vh" bg="gray.0">
      <Stack align="center" gap="md">
        {!error && <Loader size="xl" variant="dots" />}
        <Text size="lg" fw={500} c={error ? 'red' : 'dimmed'}>
          {t(error ? 'oauth.startFailed' : 'oauth.starting')}
        </Text>
        {error && (
          <Button component={Link} to={routes.login}>
            {t('oauth.backToLogin')}
          </Button>
        )}
      </Stack>
    </Center>
  );
}

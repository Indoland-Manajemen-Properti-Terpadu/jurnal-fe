import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, Center, Loader, Stack, Text } from '@mantine/core';
import { useOAuthExchange } from '@/module/authentication/presentation/hooks/useOAuthExchange';
import { consumeOAuthState } from '@/module/authentication/domain/oauthState';
import { routes } from '@/router/routes';

import { useTranslation } from '@/i18n';

export default function OAuthCallbackPage() {
  const { t: ta } = useTranslation('authentication');
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const providerError = searchParams.get('error');
  const { mutate: exchangeCode } = useOAuthExchange();
  const exchangeAttempted = useRef(false);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    if (exchangeAttempted.current) return;
    exchangeAttempted.current = true;
    const validState = consumeOAuthState(state);
    if (providerError || !code || !validState) {
      setInvalid(true);
      return;
    }
    exchangeCode(code);
  }, [code, state, providerError, exchangeCode]);

  return (
    <Center h="100vh" bg="gray.0">
      <Stack align="center" gap="md">
        {!invalid && <Loader size="xl" variant="dots" />}
        <Text size="lg" fw={500} c={invalid ? 'red' : 'dimmed'}>
          {ta(invalid ? 'oauth.invalidState' : 'oauth.waiting')}
        </Text>
        {invalid && (
          <Button component={Link} to={routes.login}>
            {ta('oauth.backToLogin')}
          </Button>
        )}
      </Stack>
    </Center>
  );
}

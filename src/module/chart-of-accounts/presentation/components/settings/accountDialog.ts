/** The dialogs of "Kelola Bagan Akun" open at one size, so moving between them does not jump. */
export const ACCOUNT_DIALOG = {
  size: 'min(1180px, 94vw)',
  scrollBody: 'calc(90dvh - 160px)',
  bodyHeight: 'min(580px, calc(90dvh - 160px))',
} as const;

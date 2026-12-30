import type { ReactNode } from 'react';
import { Grid } from '@mantine/core';

/** Two cards on the shared 8:4 columns; a card the user may not see leaves its room to the other. */
export function CardRow({ main, side }: Readonly<{ main: ReactNode; side: ReactNode }>) {
  if (!main && !side) return null;
  const both = Boolean(main && side);
  return (
    <Grid gutter="md">
      {main && <Grid.Col span={{ base: 12, lg: both ? 8 : 12 }}>{main}</Grid.Col>}
      {side && <Grid.Col span={{ base: 12, lg: both ? 4 : 12 }}>{side}</Grid.Col>}
    </Grid>
  );
}

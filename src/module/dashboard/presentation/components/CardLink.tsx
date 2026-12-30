import { Button } from '@mantine/core';
import classes from './dashboard.module.css';

/** Text link in a card header; its label lines up with the card's right edge. */
export function CardLink({ label, onClick }: Readonly<{ label: string; onClick: () => void }>) {
  return (
    <Button variant="subtle" size="xs" radius="md" className={classes.cardLink} onClick={onClick}>
      {label}
    </Button>
  );
}

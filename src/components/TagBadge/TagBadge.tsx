import { Badge, Group } from '@mantine/core';
import { palette } from '@/theme';

type TagBadgesProps = {
  tags: { id: string; name: string; color?: string | null }[];
};

/**
 * Transaction tags in their saved colour. The text is the colour darkened so it stays readable
 * on its own light tint.
 */
export function TagBadges({ tags }: Readonly<TagBadgesProps>) {
  if (tags.length === 0) return null;
  return (
    <Group gap={4} wrap="wrap">
      {tags.map((tag) => {
        const color = tag.color || palette.blue[500];
        return (
          <Badge
            key={tag.id || tag.name}
            size="xs"
            radius="sm"
            variant="light"
            tt="none"
            fw={600}
            styles={{
              root: {
                background: `color-mix(in srgb, ${color} 12%, white)`,
                color: `color-mix(in srgb, ${color} 60%, black)`,
              },
            }}
          >
            {tag.name}
          </Badge>
        );
      })}
    </Group>
  );
}

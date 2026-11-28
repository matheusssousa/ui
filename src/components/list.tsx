import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../utils.js';
import { ListItem, type ListItemProps } from './list-item.js';
import type { UIColor } from './theme.js';

export const listVariants = cva('m-0 w-full list-none p-0', {
  variants: {
    variant: {
      default: 'bg-transparent',
      outlined: 'overflow-hidden rounded-xl border border-border bg-card',
      soft: 'rounded-xl bg-muted/35',
      separated: 'bg-transparent',
    },
    spacing: {
      none: '',
      sm: 'space-y-1',
      md: 'space-y-2',
      lg: 'space-y-3',
    },
  },
  compoundVariants: [
    { variant: 'outlined', spacing: ['sm', 'md', 'lg'], className: 'p-1' },
    { variant: 'soft', spacing: ['sm', 'md', 'lg'], className: 'p-1' },
    { variant: 'separated', spacing: 'none', className: 'space-y-2' },
  ],
  defaultVariants: { variant: 'default', spacing: 'sm' },
});

/** Configuração declarativa de um item da lista. */
export interface ListEntry extends Omit<ListItemProps, 'id'> {
  /** Identificador estável usado como chave do item. */
  id: React.Key;
}

/** Lista semântica que organiza `ListItem` com superfície, espaçamento e divisores. */
export interface ListProps
  extends Omit<React.HTMLAttributes<HTMLUListElement>, 'children'>,
    VariantProps<typeof listVariants> {
  /** Itens declarativos renderizados como `ListItem`. */
  items?: ListEntry[];
  /** Itens customizados; cada filho é envolvido por um elemento `li`. */
  children?: React.ReactNode;
  /** Conteúdo exibido quando não há itens nem filhos. */
  emptyState?: React.ReactNode;
  /** Exibe divisores entre os itens. */
  divided?: boolean;
  /** Variante padrão aplicada aos itens declarativos. */
  itemVariant?: ListItemProps['variant'];
  /** Tamanho padrão aplicado aos itens declarativos. */
  itemSize?: ListItemProps['size'];
  /** Cor padrão aplicada aos itens declarativos. */
  itemColor?: UIColor;
  /** Classes adicionais aplicadas a cada elemento `li`. */
  itemClassName?: string;
}

const List = React.forwardRef<HTMLUListElement, ListProps>(function List(
  {
    items,
    children,
    emptyState,
    divided = false,
    itemVariant,
    itemSize,
    itemColor,
    itemClassName,
    variant,
    spacing,
    className,
    ...props
  },
  ref,
) {
  const declarativeItems = items?.map(({ id, variant: entryVariant, size, color, ...item }) => (
    <ListItem
      key={id}
      variant={entryVariant ?? itemVariant}
      size={size ?? itemSize}
      color={color ?? itemColor}
      {...item}
    />
  ));
  const content = declarativeItems?.length ? declarativeItems : React.Children.toArray(children);

  if (!content.length && emptyState) {
    return (
      <ul ref={ref} className={cn(listVariants({ variant, spacing }), className)} {...props}>
        <li>{emptyState}</li>
      </ul>
    );
  }

  return (
    <ul ref={ref} className={cn(listVariants({ variant, spacing }), divided && 'divide-y divide-border', className)} {...props}>
      {content.map((item, index) => (
        <li key={React.isValidElement(item) && item.key != null ? item.key : index} className={cn(divided && 'py-1 first:pt-0 last:pb-0', itemClassName)}>
          {item}
        </li>
      ))}
    </ul>
  );
});

List.displayName = 'List';

export { List };
